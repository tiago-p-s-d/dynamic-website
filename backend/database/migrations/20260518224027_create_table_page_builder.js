/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.up = async function(knex) {
  await knex.schema.createTable('pages', (table) => {
    table.increments('id').primary();
    table.string('url').notNullable().unique();
    table.string('title').notNullable(); 
    table.timestamps(true, true);
  });


  await knex.schema.createTable('components', (table) => {
    table.increments('id').primary();
    table.string('name').notNullable().unique(); 
    table.string('description'); 
    table.timestamps(true, true);
  });


  await knex.schema.createTable('page_components', (table) => {
    table.increments('id').primary();
    

    table.integer('page_id').unsigned().notNullable()
      .references('id').inTable('pages').onDelete('CASCADE');

    table.integer('component_id').unsigned().notNullable()
      .references('id').inTable('components').onDelete('RESTRICT');

    table.integer('parent_id').unsigned().nullable()
      .references('id').inTable('page_components').onDelete('CASCADE');

    table.integer('order_index').notNullable().defaultTo(0); 

    table.json('config').nullable(); 

    table.timestamps(true, true);
  });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.down = async function(knex) {
  await knex.schema.dropTable('page_components');
  await knex.schema.dropTable('components');
  await knex.schema.dropTable('pages');
};