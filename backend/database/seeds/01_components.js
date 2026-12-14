/**
 * Base component catalog. Uses upsert (instead of delete + insert) so it can be
 * re-run safely even when page_components already reference these rows.
 * @param { import("knex").Knex } knex
 */
exports.seed = async function (knex) {
  await knex('components')
    .insert([
      { name: 'text', description: 'Bloco de texto (text, color, fontSize, fontWeight, textAlign, tag...)' },
      { name: 'container', description: 'Agrupa outros componentes em flex/grid' },
      { name: 'button', description: 'Botão com link/navegação' },
      { name: 'image', description: 'Imagem (src, alt, width, height...)' },
      { name: 'html', description: 'Bloco de HTML e CSS customizado' },
    ])
    .onConflict('name')
    .merge(['description']);
};
