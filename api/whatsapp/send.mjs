/* Servidor de envio automático pela API oficial do WhatsApp (WhatsApp Cloud API da Meta).
   Publique como função de servidor (ex.: Vercel em /api/whatsapp/send, ou Supabase Edge Function).
   No painel, em "Enviar cardápio" > "Automático", cole o endereço base (ex.: https://seusite.com.br/api/whatsapp).
   O painel chama POST {endereço}/send uma vez por cliente, com pausa entre eles (envio aos poucos).

   Variáveis de ambiente (NUNCA no navegador):
     WHATSAPP_TOKEN          token permanente do app na Meta
     WHATSAPP_PHONE_ID       ID do número comercial
     TEMPLATE_CONVITE        nome do modelo aprovado para o convite   (variáveis: {{1}} nome, {{2}} prato)
     TEMPLATE_CARDAPIO       nome do modelo aprovado para o cardápio  (variáveis: {{1}} nome, {{2}} prato)
     PAINEL_ORIGIN           endereço do site, para liberar o CORS (ex.: https://seusite.com.br)
     PAINEL_CHAVE            uma senha longa; cole a mesma no painel (o painel envia no cabeçalho x-painel-chave)

   Importante: para falar com quem não te mandou mensagem nas últimas 24h, a Meta só aceita
   MODELOS APROVADOS. Por isso o texto livre gerado no painel vira um modelo com variáveis.
   Cadastre na Meta um ou mais modelos de "Marketing" parecidos com os convites do painel. */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', process.env.PAINEL_ORIGIN || '');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-painel-chave');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!process.env.PAINEL_CHAVE || req.headers['x-painel-chave'] !== process.env.PAINEL_CHAVE) return res.status(401).json({ ok: false });

  const { to, kind, params = {} } = req.body || {};
  if (!/^55\d{10,11}$/.test(String(to || ''))) return res.status(400).json({ ok: false, error: 'numero' });
  const template = kind === 'cardapio' ? (process.env.TEMPLATE_CARDAPIO || 'cardapio_do_dia') : (process.env.TEMPLATE_CONVITE || 'convite_marmita');

  const r = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to, type: 'template',
      template: { name: template, language: { code: 'pt_BR' }, components: [{ type: 'body', parameters: [params.nome || 'cliente', params.prato || 'comida caseira'].map(text => ({ type: 'text', text: String(text) })) }] }
    })
  });
  const data = await r.json().catch(() => ({}));
  return res.status(r.ok ? 200 : 502).json({ ok: r.ok, id: data?.messages?.[0]?.id, error: data?.error?.message });
}
