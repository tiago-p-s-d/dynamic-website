/**
 * Adds `custom_css` and `custom_js` columns to `pages` so per-page CSS and JS
 * edited in the builder are persisted in MySQL and included in exports.
 * @param { import("knex").Knex } knex
 */
exports.up = async function (knex) {
  await knex.schema.alterTable('pages', (table) => {
    table.text('custom_css').nullable().after('title');
    table.text('custom_js').nullable().after('custom_css');
  });
};

/**
 * @param { import("knex").Knex } knex
 */
exports.down = async function (knex) {
  await knex.schema.alterTable('pages', (table) => {
    table.dropColumn('custom_js');
    table.dropColumn('custom_css');
  });
};
