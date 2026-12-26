/* Fala com o mundo em tempo real (Durable Object World) a partir das rotas. */

/* fala com o mundo em tempo real (Durable Object) */
export async function mundo(env, o) {
  try {
    return await (
      await env.WORLD.get(env.WORLD.idFromName('aldor')).fetch('https://mundo/mod', {
        method: 'POST',
        body: JSON.stringify(o),
      })
    ).json();
  } catch (e) {
    return {};
  }
}
