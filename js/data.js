/* Tempero & Sabor — dados de exemplo e ilustrações.
   Tudo aqui é editável pelo painel (/#admin). Para trocar os dados padrão
   antes de publicar, edite DEFAULT_DB abaixo. */
'use strict';

const DEFAULT_DB = {
  version: 2,
  store: {
    name: 'Tempero & Sabor',
    slogan: 'Gostinho de comida de vó',
    city: 'Poços de Caldas/MG',
    address: 'Av. Fosco Pardini, 2085 – Jardim Quisisana, Poços de Caldas/MG, 37701-608',
    lat: -21.7969987, lng: -46.5674293,
    mapEmbed: false,                    // true quando o site estiver no domínio próprio (mostra o mapa do Google embutido)
    whatsapp: '5535998836935',          // DDI + DDD + número, só dígitos
    instagram: 'temperoesabor.pcs',
    pixKey: 'temperoesabor@exemplo.com',
    pixName: 'TEMPERO E SABOR',
    pixCity: 'POCOS DE CALDAS',
    siteUrl: 'https://andrezanqueta40-stack.github.io/tempero-e-sabor/',                        // link do site publicado (deixe vazio até ter o domínio)
    cutoff: '13:30',                    // horário limite de pedidos
    mode: 'auto',                       // auto | open | closed
    preorder: true,                     // aceita encomenda para o próximo dia quando fechado
    sendTime: '08:30', autoSend: false,
    apiUrl: '',                         // servidor de envio pela API oficial do WhatsApp (veja api/whatsapp/send.mjs)
    sendGap: 30, sendBatch: 10, sendPause: 5,   // envio aos poucos: segundos entre clientes, mensagens por lote, minutos de descanso
    hours: [                            // 0 = domingo
      { on: false, open: '10:30', close: '14:30' },
      { on: true,  open: '10:30', close: '14:30' },
      { on: true,  open: '10:30', close: '14:30' },
      { on: true,  open: '10:30', close: '14:30' },
      { on: true,  open: '10:30', close: '14:30' },
      { on: true,  open: '10:30', close: '14:30' },
      { on: true,  open: '10:30', close: '14:00' }
    ]
  },
  admin: { phone: '35998836935', hash: 'b9c656d386ccc8ec19208b8e9d523327ef96401647ab8694e7317785e3b8ef80' },  // login do dono: número + senha (guardada só como código SHA-256; troque no painel)
  dailyPrices: { P: 19.9, M: 23.9, G: 27.9 },
  sizes: {
    P: { label: 'Pequena', weight: '400g', price: 18.9, limits: { base: 1, feijao: 1, proteina: 1, acomp: 2, salada: 1 } },
    M: { label: 'Média',   weight: '600g', price: 22.9, limits: { base: 1, feijao: 1, proteina: 1, acomp: 3, salada: 1 } },
    G: { label: 'Grande',  weight: '800g', price: 26.9, limits: { base: 2, feijao: 1, proteina: 2, acomp: 4, salada: 2 } }
  },
  week: {
    1: { name: 'Bife acebolado', desc: 'Bife macio acebolado, arroz soltinho, feijão carioca, batata frita sequinha e salada de alface e tomate.', parts: ['Arroz', 'Feijão', 'Bife', 'Cebola', 'Batata frita', 'Alface', 'Tomate'], art: ['bife', 'batata'], photo: '' },
    2: { name: 'Frango à parmegiana', desc: 'Filé de frango empanado com molho de tomate e queijo gratinado, arroz, feijão e purê de batata cremoso.', parts: ['Arroz', 'Feijão', 'Frango empanado', 'Molho de tomate', 'Queijo', 'Purê'], art: ['parmegiana', 'pure'], photo: '' },
    3: { name: 'Strogonoff de frango', desc: 'Strogonoff cremoso com champignon, arroz branco, batata palha crocante e salada de repolho.', parts: ['Arroz', 'Strogonoff', 'Champignon', 'Batata palha', 'Salada de repolho'], art: ['strogonoff', 'palha'], photo: '' },
    4: { name: 'Carne de panela com mandioca', desc: 'Carne cozida lentamente no molho com mandioca, arroz, feijão e couve refogada no alho.', parts: ['Arroz', 'Feijão', 'Carne de panela', 'Mandioca', 'Couve'], art: ['panela', 'couve'], photo: '' },
    5: { name: 'Filé de tilápia empanado', desc: 'Tilápia empanada e dourada, arroz, feijão, purê de batata e vinagrete fresquinho.', parts: ['Arroz', 'Feijão', 'Tilápia', 'Purê', 'Vinagrete', 'Cebola'], art: ['peixe', 'vinagrete'], photo: '' },
    6: { name: 'Feijoada completa', desc: 'Feijoada caprichada com arroz, couve refogada, farofa, torresmo e laranja.', parts: ['Arroz', 'Feijoada', 'Couve', 'Farofa', 'Torresmo', 'Laranja'], art: ['feijoada', 'couve'], photo: '' },
    0: { name: 'Frango assado', desc: 'Frango assado com ervas, arroz, maionese e farofa.', parts: ['Arroz', 'Frango assado', 'Maionese', 'Farofa'], art: ['frango', 'farofa'], photo: '' }
  },
  build: {
    base: [
      { id: 'b1', name: 'Arroz branco', add: 0, out: false },
      { id: 'b2', name: 'Arroz integral', add: 0, out: false },
      { id: 'b3', name: 'Macarrão alho e óleo', add: 0, out: false }
    ],
    feijao: [
      { id: 'f1', name: 'Feijão carioca', add: 0, out: false },
      { id: 'f2', name: 'Feijão preto', add: 0, out: false },
      { id: 'f3', name: 'Feijão tropeiro', add: 2, out: false },
      { id: 'f4', name: 'Sem feijão', add: 0, out: false }
    ],
    proteina: [
      { id: 'p1', name: 'Frango grelhado', add: 0, out: false },
      { id: 'p2', name: 'Bife acebolado', add: 0, out: false },
      { id: 'p3', name: 'Carne de panela', add: 0, out: false },
      { id: 'p4', name: 'Linguiça toscana', add: 0, out: false },
      { id: 'p5', name: 'Ovo frito (2 un.)', add: 0, out: false },
      { id: 'p6', name: 'Filé de tilápia', add: 3, out: true },
      { id: 'p7', name: 'Picanha na chapa', add: 5, out: false }
    ],
    acomp: [
      { id: 'a1', name: 'Farofa', add: 0, out: false },
      { id: 'a2', name: 'Purê de batata', add: 0, out: false },
      { id: 'a3', name: 'Batata frita', add: 2, out: false },
      { id: 'a4', name: 'Legumes refogados', add: 0, out: false },
      { id: 'a5', name: 'Mandioca cozida', add: 0, out: false },
      { id: 'a6', name: 'Maionese', add: 0, out: false },
      { id: 'a7', name: 'Couve refogada', add: 0, out: false },
      { id: 'a8', name: 'Banana à milanesa', add: 1.5, out: false }
    ],
    salada: [
      { id: 's1', name: 'Alface e tomate', add: 0, out: false },
      { id: 's2', name: 'Vinagrete', add: 0, out: false },
      { id: 's3', name: 'Salada de repolho', add: 0, out: false },
      { id: 's4', name: 'Sem salada', add: 0, out: false }
    ]
  },
  drinks: [
    { id: 'd1', name: 'Refrigerante lata', note: '350 ml – Coca, Guaraná ou Fanta', price: 6, art: 'lata', out: false },
    { id: 'd2', name: 'Refrigerante 2 litros', note: 'Coca-Cola ou Guaraná', price: 14, art: 'garrafa', out: false },
    { id: 'd3', name: 'Suco natural de laranja', note: '500 ml, feito na hora', price: 8, art: 'suco', out: false },
    { id: 'd4', name: 'Suco de maracujá', note: '500 ml', price: 8, art: 'sucoAm', out: false },
    { id: 'd5', name: 'Água mineral', note: '500 ml, sem gás', price: 3, art: 'agua', out: false },
    { id: 'd6', name: 'Água com gás', note: '500 ml', price: 3.5, art: 'agua', out: true }
  ],
  extras: [
    { id: 'e1', name: 'Ovo frito', note: 'Gema mole ou dura', price: 3, art: 'ovo', out: false },
    { id: 'e2', name: 'Porção extra de carne', note: 'Da proteína do dia', price: 8, art: 'carne', out: false },
    { id: 'e3', name: 'Porção de batata frita', note: '200 g', price: 9, art: 'fritas', out: false },
    { id: 'e4', name: 'Pudim de leite', note: 'Sobremesa do dia', price: 7, art: 'pudim', out: false },
    { id: 'e5', name: 'Mousse de maracujá', note: 'Pote 150 ml', price: 6, art: 'mousse', out: false }
  ],
  bairros: [
    { name: 'Centro', fee: 5 }, { name: 'Jardim dos Estados', fee: 6 }, { name: 'Vila Cruz', fee: 6 },
    { name: 'São Benedito', fee: 6 }, { name: 'Vila Nova', fee: 6 }, { name: 'Jardim Country Club', fee: 7 },
    { name: 'Jardim Quisisana', fee: 4 }, { name: 'Jardim Ipê', fee: 8 }, { name: 'Santa Ângela', fee: 8 },
    { name: 'Jardim Kennedy', fee: 8 }, { name: 'Jardim Bandeirantes', fee: 9 }, { name: 'Parque Pinheiros', fee: 9 },
    { name: 'Jardim Esperança', fee: 10 }
  ],
  customers: [
    { id: 'c1', name: 'Maria Aparecida', phone: '35998761234', bairro: 'Centro', note: 'Prefere pouco sal', consent: true, optout: false, origin: 'manual' },
    { id: 'c2', name: 'João Batista', phone: '35991234567', bairro: 'Jardim dos Estados', note: '', consent: true, optout: false, origin: 'manual' },
    { id: 'c3', name: 'Ana Paula', phone: '35988887777', bairro: 'Vila Cruz', note: 'Trabalha no hospital, entrega na recepção', consent: true, optout: false, origin: 'manual' },
    { id: 'c4', name: 'Carlos Eduardo', phone: '35997776655', bairro: 'Jardim Country Club', note: '', consent: true, optout: false, origin: 'manual' },
    { id: 'c5', name: 'Fernanda Lima', phone: '35996665544', bairro: 'Centro', note: '', consent: false, optout: false, origin: 'manual' },
    { id: 'c6', name: 'Roberto Silva', phone: '35995554433', bairro: 'São Benedito', note: 'Pediu para sair em 10/11', consent: true, optout: true, origin: 'manual' }
  ],
  removables: ['Cebola', 'Alho', 'Cheiro-verde', 'Pimenta', 'Sal'],
  invites: [
    'Oii, {nome}! 🥰 Aqui é da {loja}. Hoje a cozinha tá cheirosa demais: *{prato}* 🍛 Bateu a fome? Faça seu pedido {pedir} que a gente leva quentinha até você! 💛',
    'Psiu, {nome}! 👀 Tem marmita caseira saindo do fogão hoje na {loja}. O prato do dia é *{prato}*. Peça {pedir} até {horario} 🍽️✨',
    '{nome}, que tal um almoço com gostinho de comida de vó? 👵💛 Hoje tem *{prato}* a partir de R$ {p}. É só pedir {pedir} 🛵',
    '{saudacao}, {nome}! 😊 Passando pra te lembrar que hoje tem *{prato}* fresquinho aqui na {loja}. Você também pode montar a sua do seu jeito. Peça {pedir} 😋',
    'Oi, {nome}! 🧡 A {loja} preparou tudo com carinho hoje: *{prato}*. Garanta a sua marmita até {horario}, pedindo {pedir}. Te esperamos! 🤗'
  ],
  template: '{saudacao}, {nome}! 😊 Hoje na {loja} tem: *{prato}* 🍛\nP R$ {p} | M R$ {m} | G R$ {g}\nPeça {pedir} até {horario}.\nPara não receber mais, responda SAIR.',
  inviteFoot: '\n\n(Para não receber mais, responda SAIR)',
  orders: [],
  broadcasts: [],
  seq: 100
};

/* ---------- Ilustrações (placeholders até chegarem as fotos reais) ---------- */
const ART = (() => {
  let uid = 0;
  const rnd = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const C = { kraft: '#c99561', kraftD: '#a8743f', kraftL: '#e3b884' };

  function scatter(r, n, x, y, w, h, fn) { let o = ''; for (let i = 0; i < n; i++) o += fn(x + r() * w, y + r() * h, r()); return o; }

  function food(t, x, y, w, h, seed) {
    const r = rnd(seed * 97 + 13);
    const bg = (c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    switch (t) {
      case 'arroz': return bg('#f8f1e1') + scatter(r, 90, x, y, w, h, (a, b, q) => `<ellipse cx="${a}" cy="${b}" rx="5" ry="2.2" fill="${q > .5 ? '#fffdf6' : '#ece2cc'}" transform="rotate(${q * 180} ${a} ${b})"/>`);
      case 'feijao': return bg('#5a2e17') + scatter(r, 55, x, y, w, h, (a, b, q) => `<ellipse cx="${a}" cy="${b}" rx="6" ry="4" fill="${q > .5 ? '#7a3f20' : '#45210f'}" transform="rotate(${q * 180} ${a} ${b})"/>`) + scatter(r, 14, x, y, w, h, (a, b) => `<ellipse cx="${a}" cy="${b}" rx="2" ry="1.2" fill="#b77a52" opacity=".7"/>`);
      case 'feijoada': return bg('#2e170c') + scatter(r, 50, x, y, w, h, (a, b, q) => `<ellipse cx="${a}" cy="${b}" rx="6" ry="4" fill="${q > .5 ? '#3d1f10' : '#1d0e06'}"/>`) + scatter(r, 9, x + 8, y + 8, w - 16, h - 16, (a, b) => `<circle cx="${a}" cy="${b}" r="11" fill="#8d3b26"/><circle cx="${a}" cy="${b}" r="7" fill="#b55a3e"/><circle cx="${a - 2}" cy="${b - 2}" r="2" fill="#e9b39a"/>`);
      case 'bife': return bg('#e9c48d') + scatter(r, 2, x + 10, y + 10, w - 90, h - 60, (a, b, q) => `<rect x="${a}" y="${b}" width="78" height="48" rx="22" fill="#7b3a1b" transform="rotate(${q * 30 - 15} ${a + 39} ${b + 24})"/><rect x="${a + 8}" y="${b + 8}" width="62" height="32" rx="16" fill="#91482a" transform="rotate(${q * 30 - 15} ${a + 39} ${b + 24})"/>`) + scatter(r, 18, x, y, w, h, (a, b, q) => `<path d="M${a} ${b}q8 -8 16 0" stroke="#f6e7c4" stroke-width="3.2" fill="none" transform="rotate(${q * 360} ${a + 8} ${b})"/>`);
      case 'parmegiana': return bg('#c43a1f') + `<rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="${h - 24}" rx="24" fill="#e7a548"/><path d="M${x + 22} ${y + 30} q${w / 3} -20 ${w - 44} 4 q-10 ${h / 2} -${w / 3} ${h - 50} q-${w / 3} 8 -${w / 3 - 4} -${h - 46}z" fill="#f7dd8a"/>` + scatter(r, 10, x + 24, y + 24, w - 48, h - 48, (a, b) => `<circle cx="${a}" cy="${b}" r="4" fill="#d9822d" opacity=".7"/>`) + scatter(r, 5, x + 20, y + 20, w - 40, h - 40, (a, b) => `<path d="M${a} ${b}l4 -6l4 6z" fill="#3d7a2a"/>`);
      case 'strogonoff': return bg('#e6a979') + scatter(r, 16, x, y, w, h, (a, b, q) => `<rect x="${a}" y="${b}" width="18" height="12" rx="5" fill="${q > .5 ? '#f3d9a8' : '#e9c88f'}"/>`) + scatter(r, 7, x, y, w, h, (a, b) => `<circle cx="${a}" cy="${b}" r="7" fill="#d9c6a6"/><rect x="${a - 2}" y="${b}" width="4" height="7" fill="#cbb48e"/>`);
      case 'panela': return bg('#7a3417') + scatter(r, 10, x, y, w, h, (a, b, q) => `<rect x="${a - 14}" y="${b - 10}" width="28" height="22" rx="8" fill="${q > .5 ? '#5a2410' : '#6c2d14'}"/>`) + scatter(r, 6, x, y, w, h, (a, b, q) => `<rect x="${a - 16}" y="${b - 8}" width="32" height="16" rx="6" fill="#f2e4b8" transform="rotate(${q * 90} ${a} ${b})"/>`);
      case 'peixe': return bg('#f1e9d4') + scatter(r, 2, x + 8, y + 8, w - 100, h - 64, (a, b, q) => `<path d="M${a} ${b + 26} q40 -36 88 -6 q-6 26 -88 6z" fill="#d99a3e" transform="rotate(${q * 20 - 10} ${a + 44} ${b + 20})"/><path d="M${a + 10} ${b + 24} q34 -22 70 -4" stroke="#f3c776" stroke-width="4" fill="none" transform="rotate(${q * 20 - 10} ${a + 44} ${b + 20})"/>`) + `<circle cx="${x + w - 22}" cy="${y + h - 22}" r="13" fill="#f4e35f"/><circle cx="${x + w - 22}" cy="${y + h - 22}" r="8" fill="#fbf2a0"/>`;
      case 'frango': return bg('#e8c27a') + scatter(r, 4, x + 8, y + 8, w - 50, h - 44, (a, b, q) => `<ellipse cx="${a + 20}" cy="${b + 16}" rx="26" ry="18" fill="#b8651f"/><ellipse cx="${a + 16}" cy="${b + 12}" rx="16" ry="9" fill="#d98a35"/><path d="M${a + 36} ${b + 24}l14 10" stroke="#f3e0c0" stroke-width="7" stroke-linecap="round"/>`);
      case 'batata': return bg('#f0dcaa') + scatter(r, 22, x, y, w, h, (a, b, q) => `<rect x="${a - 3}" y="${b - 18}" width="10" height="38" rx="3" fill="${q > .5 ? '#f7c948' : '#eab230'}" transform="rotate(${q * 140} ${a} ${b})"/>`);
      case 'palha': return bg('#f2d68b') + scatter(r, 70, x, y, w, h, (a, b, q) => `<path d="M${a} ${b}l${8 + q * 6} ${q * 6 - 3}" stroke="${q > .5 ? '#e0a12b' : '#c98918'}" stroke-width="2.4" stroke-linecap="round"/>`);
      case 'pure': return bg('#f6e3a3') + `<path d="M${x + 10} ${y + h * .5} q${w * .25} -${h * .35} ${w * .5} 0 t${w * .45} 0" stroke="#e8cc7e" stroke-width="6" fill="none"/><path d="M${x + 16} ${y + h * .75} q${w * .25} -${h * .3} ${w * .5} 0 t${w * .4} 0" stroke="#e8cc7e" stroke-width="5" fill="none"/>` + `<circle cx="${x + w * .5}" cy="${y + h * .35}" r="5" fill="#fff6c9"/>`;
      case 'couve': return bg('#2f6a22') + scatter(r, 40, x, y, w, h, (a, b, q) => `<path d="M${a} ${b}q10 ${q * 10 - 5} 22 0" stroke="${q > .5 ? '#5a9a35' : '#3f7d27'}" stroke-width="4" fill="none" stroke-linecap="round"/>`) + scatter(r, 8, x, y, w, h, (a, b) => `<circle cx="${a}" cy="${b}" r="2.4" fill="#e9d9a8"/>`);
      case 'farofa': return bg('#e8c27a') + scatter(r, 120, x, y, w, h, (a, b, q) => `<circle cx="${a}" cy="${b}" r="${1.5 + q * 2}" fill="${q > .6 ? '#c98d3d' : q > .3 ? '#f2d79b' : '#8a4b1f'}"/>`);
      case 'vinagrete': return bg('#f6efe0') + scatter(r, 30, x, y, w, h, (a, b, q) => `<rect x="${a}" y="${b}" width="9" height="9" rx="2" fill="${q > .66 ? '#d8352a' : q > .33 ? '#5da83a' : '#f1e6c8'}"/>`);
      case 'salada': return bg('#7cb342') + scatter(r, 14, x, y, w, h, (a, b, q) => `<path d="M${a} ${b}q14 -20 28 0q-14 14 -28 0z" fill="${q > .5 ? '#9ccc65' : '#558b2f'}"/>`) + scatter(r, 5, x + 10, y + 10, w - 20, h - 20, (a, b) => `<circle cx="${a}" cy="${b}" r="10" fill="#e53935"/><circle cx="${a}" cy="${b}" r="6" fill="#ef7a6d"/>`);
      case 'legumes': return bg('#f3e7c9') + scatter(r, 18, x, y, w, h, (a, b, q) => `<rect x="${a}" y="${b}" width="12" height="12" rx="3" fill="${q > .5 ? '#ef8a2c' : '#7fb24a'}"/>`);
      case 'macarrao': return bg('#f3d27a') + scatter(r, 26, x, y, w, h, (a, b, q) => `<path d="M${a} ${b}q12 -12 24 0t24 0" stroke="${q > .5 ? '#f7e3a1' : '#e2b54c'}" stroke-width="5" fill="none" stroke-linecap="round"/>`);
      default: return bg('#eee');
    }
  }

  function marmita([prot, side], seed = 1) {
    const id = 'm' + (++uid);
    const comp = [
      { x: 30, y: 30, w: 170, h: 120, t: 'arroz' }, { x: 30, y: 150, w: 170, h: 100, t: prot === 'feijoada' ? 'arroz' : 'feijao' },
      { x: 214, y: 30, w: 176, h: 126, t: prot }, { x: 214, y: 166, w: 176, h: 84, t: side }
    ];
    let clips = '', body = '';
    const groups = [[0, 1, 30, 30, 170, 220], [2, 2, 214, 30, 176, 126], [3, 3, 214, 166, 176, 84]];
    groups.forEach(([a, b, x, y, w, h], i) => {
      clips += `<clipPath id="${id}c${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16"/></clipPath>`;
      let g = '';
      for (let k = a; k <= b; k++) { const c = comp[k]; g += food(c.t, c.x, c.y, c.w, c.h, seed + k); }
      if (a !== b) g += `<path d="M30 152 q85 -14 170 4" stroke="rgba(0,0,0,.12)" stroke-width="3" fill="none"/>`;
      body += `<g clip-path="url(#${id}c${i})">${g}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="url(#${id}sh)"/></g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="none" stroke="${C.kraftD}" stroke-width="3"/>`;
    });
    return `<svg viewBox="0 0 420 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustração da marmita"><defs>${clips}
      <linearGradient id="${id}sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".14"/><stop offset=".18" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".12"/></linearGradient>
      <linearGradient id="${id}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.kraftL}"/><stop offset="1" stop-color="${C.kraft}"/></linearGradient></defs>
      <rect x="8" y="8" width="404" height="264" rx="34" fill="url(#${id}k)"/><rect x="8" y="8" width="404" height="264" rx="34" fill="none" stroke="${C.kraftD}" stroke-width="3"/>
      <rect x="18" y="18" width="384" height="244" rx="26" fill="${C.kraftD}" opacity=".35"/>${body}</svg>`;
  }

  const items = {
    lata: `<svg viewBox="0 0 100 120"><rect x="28" y="14" width="44" height="96" rx="9" fill="#c62828"/><rect x="28" y="14" width="44" height="12" rx="6" fill="#cfd8dc"/><rect x="28" y="98" width="44" height="12" rx="6" fill="#b0bec5"/><path d="M28 50q22 14 44 0v18q-22 14 -44 0z" fill="#fff" opacity=".9"/><rect x="34" y="30" width="6" height="64" rx="3" fill="#fff" opacity=".25"/></svg>`,
    garrafa: `<svg viewBox="0 0 100 120"><path d="M42 6h16v14q14 10 14 30v58q0 6 -6 6h-32q-6 0 -6 -6v-58q0 -20 14 -30z" fill="#3e2723" opacity=".9"/><rect x="42" y="4" width="16" height="8" rx="2" fill="#c62828"/><rect x="28" y="56" width="44" height="26" fill="#c62828"/><path d="M34 66q16 8 32 0" stroke="#fff" stroke-width="3" fill="none"/><rect x="34" y="34" width="5" height="70" rx="2" fill="#fff" opacity=".2"/></svg>`,
    suco: `<svg viewBox="0 0 100 120"><path d="M26 22h48l-6 88q-1 6 -7 6h-22q-6 0 -7 -6z" fill="#fff" opacity=".75"/><path d="M29 40h42l-4 68q-1 5 -6 5h-22q-5 0 -6 -5z" fill="#ff9f1c"/><circle cx="70" cy="22" r="14" fill="#ffb84d"/><circle cx="70" cy="22" r="10" fill="#ffd27f"/><path d="M60 6l-10 40" stroke="#e53935" stroke-width="4" stroke-linecap="round"/></svg>`,
    sucoAm: `<svg viewBox="0 0 100 120"><path d="M26 22h48l-6 88q-1 6 -7 6h-22q-6 0 -7 -6z" fill="#fff" opacity=".75"/><path d="M29 40h42l-4 68q-1 5 -6 5h-22q-5 0 -6 -5z" fill="#f2c230"/><circle cx="42" cy="60" r="3" fill="#5d4037"/><circle cx="56" cy="74" r="3" fill="#5d4037"/><circle cx="48" cy="90" r="3" fill="#5d4037"/><path d="M60 6l-10 40" stroke="#43a047" stroke-width="4" stroke-linecap="round"/></svg>`,
    agua: `<svg viewBox="0 0 100 120"><path d="M42 8h16v10q12 8 12 22v66q0 6 -6 6h-28q-6 0 -6 -6v-66q0 -14 12 -22z" fill="#b3e5fc" opacity=".9"/><rect x="42" y="4" width="16" height="8" rx="2" fill="#0277bd"/><rect x="30" y="54" width="40" height="22" fill="#0288d1"/><rect x="36" y="30" width="5" height="70" rx="2" fill="#fff" opacity=".5"/></svg>`,
    ovo: `<svg viewBox="0 0 100 100"><path d="M18 52q-6 -26 22 -34q22 -10 38 8q18 18 2 38q-14 20 -38 14q-22 -4 -24 -26z" fill="#fffaf0"/><path d="M18 52q2 22 24 26q-24 -2 -24 -26z" fill="#f1e2c4"/><circle cx="50" cy="50" r="16" fill="#ffb300"/><circle cx="45" cy="45" r="5" fill="#ffe082"/></svg>`,
    carne: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="56" rx="38" ry="26" fill="#6d2f15"/><ellipse cx="48" cy="52" rx="30" ry="18" fill="#8d4021"/><path d="M28 50q20 -10 42 0" stroke="#c9774a" stroke-width="3" fill="none"/><path d="M32 60q16 -6 34 0" stroke="#c9774a" stroke-width="3" fill="none"/></svg>`,
    fritas: `<svg viewBox="0 0 100 110"><g fill="#f7c948"><rect x="30" y="10" width="9" height="50" rx="3" transform="rotate(-10 34 35)"/><rect x="44" y="6" width="9" height="54" rx="3"/><rect x="58" y="10" width="9" height="50" rx="3" transform="rotate(10 62 35)"/><rect x="37" y="16" width="9" height="46" rx="3" fill="#eab230"/><rect x="52" y="14" width="9" height="48" rx="3" fill="#eab230"/></g><path d="M24 44h52l-8 56h-36z" fill="#c62828"/><path d="M36 64q14 10 28 0" stroke="#ffcf9e" stroke-width="4" fill="none"/></svg>`,
    pudim: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="80" rx="40" ry="10" fill="#fff" opacity=".9"/><path d="M24 76l8 -40q18 -10 36 0l8 40q-26 10 -52 0z" fill="#f6c86b"/><path d="M32 36q18 -10 36 0l-2 10q-16 8 -32 0z" fill="#8a3f06"/><path d="M40 46l-2 14M60 46l2 16M50 48v10" stroke="#8a3f06" stroke-width="4" stroke-linecap="round"/></svg>`,
    mousse: `<svg viewBox="0 0 100 100"><path d="M22 34h56l-6 52q-1 6 -7 6h-30q-6 0 -7 -6z" fill="#fff" opacity=".8"/><path d="M25 48h50l-4 36q-1 5 -6 5h-30q-5 0 -6 -5z" fill="#f9dc5c"/><path d="M22 34q28 -18 56 0q-28 10 -56 0z" fill="#fbe58a"/><circle cx="44" cy="30" r="3" fill="#4e342e"/><circle cx="56" cy="32" r="3" fill="#4e342e"/></svg>`
  };

  const empty = `<svg viewBox="0 0 160 120"><ellipse cx="80" cy="104" rx="60" ry="8" fill="#eadbc4"/><rect x="26" y="40" width="108" height="62" rx="16" fill="#e3b884" stroke="#a8743f" stroke-width="3"/><rect x="36" y="50" width="88" height="42" rx="10" fill="#c99561"/><path d="M60 30q-8 -12 0 -22M80 30q-8 -12 0 -22M100 30q-8 -12 0 -22" stroke="#d9b48c" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

  return { marmita, items, empty };
})();
