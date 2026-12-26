/* Leitura do pedido: cookie e corpo JSON com limite de tamanho. */

export function cookie(req, name) {
  const c = req.headers.get('cookie') || '';
  for (const p of c.split(';')) {
    const [k, ...v] = p.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export async function body(req, max = 20000) {
  const t = await req.text();
  if (t.length > max) throw new Error('grande');
  try {
    return JSON.parse(t || '{}');
  } catch (e) {
    throw new Error('json');
  }
}
