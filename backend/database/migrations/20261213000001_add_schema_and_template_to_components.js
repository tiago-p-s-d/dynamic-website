/**
 * Adds `template` (HTML with {{key}} placeholders) and `schema` (editable field
 * definitions JSON) to `components` so users can define custom layer types.
 * @param { import("knex").Knex } knex
 */
exports.up = async function (knex) {
  await knex.schema.alterTable('components', (table) => {
    table.text('template').nullable().after('description');
    table.json('schema').nullable().after('template');
  });
};

/**
 * @param { import("knex").Knex } knex
 */
exports.down = async function (knex) {
  await knex.schema.alterTable('components', (table) => {
    table.dropColumn('schema');
    table.dropColumn('template');
  });
};
