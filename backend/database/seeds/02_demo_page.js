/**
 * Demo page at "/" so the renderer has something to show. Skipped if "/" already exists.
 * @param { import("knex").Knex } knex
 */
exports.seed = async function (knex) {
  if (await knex('pages').where({ url: '/' }).first()) return;

  const [pageId] = await knex('pages').insert({ url: '/', title: 'Home' });
  const text = await knex('components').where({ name: 'text' }).first();

  await knex('page_components').insert([
    {
      page_id: pageId,
      component_id: text.id,
      order_index: 0,
      config: JSON.stringify({ tag: 'h1', text: 'Olá, Page Builder!', color: '#1d4ed8', fontSize: 40, fontWeight: 700, textAlign: 'center' }),
    },
    {
      page_id: pageId,
      component_id: text.id,
      order_index: 1,
      config: JSON.stringify({ text: 'Este conteúdo veio do banco de dados.', color: '#374151', fontSize: 18, textAlign: 'center' }),
    },
  ]);
};
