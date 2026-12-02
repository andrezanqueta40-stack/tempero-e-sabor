# Tempero & Sabor – site da marmitaria

Site completo (cliente + painel do dono) com dados de exemplo para testar tudo antes de colocar os dados reais.

## Como abrir
- **Site:** abra `index.html` por um servidor (ex.: `npx serve .` ou `python3 -m http.server`) e acesse `http://localhost:8000`.
- **Painel do dono:** `http://localhost:8000/#admin` (ou o cadeado no topo) – entre com o número do dono e a senha. A senha fica guardada só como código (SHA-256) e é trocada no painel em "Loja e entrega" > "Acesso do dono". No site publicado, use o login do Supabase Auth.
- **Mapa:** no domínio próprio, mude `mapEmbed: true` em `js/data.js` para mostrar o mapa do Google embutido. Na prévia aparece um mapa ilustrado com os botões "Abrir no Google Maps" e "Como chegar".

## O que já funciona
- Cliente: status aberto/fechado pelo horário de Poços de Caldas, prato do dia por dia da semana (hoje em destaque), P/M/G, observação, quantidade; Monte sua Marmita em 7 passos com barra de progresso, limites por tamanho, acréscimos e itens esgotados; bebidas e extras; carrinho salvo no navegador com editar/remover/desfazer; dados do cliente lembrados; entrega com taxa por bairro ou retirada; Pix com QR Code e copia e cola com o valor exato; cartão na maquininha (crédito/débito); dinheiro com troco validado; revisão; confirmação que registra o pedido e abre o WhatsApp da loja com a mensagem formatada; tela de sucesso animada; encomenda para o próximo dia quando os pedidos do dia acabarem; botão flutuante do WhatsApp; PWA (instalável).
- Painel: pedidos do dia em tempo real com alerta sonoro, status, filtros e total vendido; cardápio da semana com fotos, preços, tamanhos e limites, itens da marmita, bebidas e extras com "esgotado hoje"; clientes com consentimento LGPD, busca, edição, descadastro, importação e exportação CSV; envio do cardápio com prévia editável, público por bairro, envio assistido (wa.me cliente a cliente) e histórico; horários, horário limite, abrir/fechar manual, Pix e bairros.

## Novidades da versão 2
- Pedido vai para o WhatsApp da loja (35) 99883-6935 numa mensagem fofa e resumida (itens, tamanho, o que tirar, total, pagamento e troco).
- Cliente pode tirar ingredientes do prato do dia e temperos da marmita montada.
- Seções "Pedir é facinho" e "Onde estamos" (Av. Fosco Pardini, 2085 – Jardim Quisisana), faixa animada, adesivo girando e animações ao rolar.
- Painel: login pelo número do dono, "Colar vários números" para salvar clientes de uma vez e "✨ Gerar mensagem fofa" para convidar cada cliente a pedir.

## Novidades da versão 3
- Contatos salvos aparecem na hora (no topo da lista, destacados) e continuam salvos depois de recarregar. Aceita número com +55, espaços ou traços.
- Na prévia do Claude os dados do dono (clientes, pedidos, cardápio) também ficam guardados no banco do artifact, então não se perdem se o navegador limpar os dados.
- Envio do convite/cardápio aos poucos: pausa entre clientes (padrão 30 s) e descanso a cada lote (padrão 10 mensagens, 5 min). O envio fica salvo e continua de onde parou.
- Mensagens com saudação automática (Bom dia/Boa tarde/Boa noite). Sem link falso: enquanto o site não tiver domínio, o convite pede para responder a mensagem.

## Envio automático (sem abrir o WhatsApp)
O painel já tem o modo "Automático": ele manda um cliente por vez, com pausa, chamando o servidor em `api/whatsapp/send.mjs`. Para funcionar:
1. Conta no Meta Business + WhatsApp Business Platform, com o número da loja verificado.
2. Modelos de mensagem (convite e cardápio) aprovados pela Meta.
3. Publicar `api/whatsapp/send.mjs` com o token nas variáveis de ambiente e colar o endereço no painel.
A Meta cobra por conversa de marketing. Não use programas não oficiais de automação: o número pode ser banido.

## Onde editar os dados
- Pelo painel (`#admin`) – as mudanças valem na hora.
- Ou direto em `js/data.js` (`DEFAULT_DB`) para trocar os dados padrão.

## Estrutura
```
index.html            página única
css/style.css         visual e animações
js/data.js            dados de exemplo + ilustrações (placeholders das fotos)
js/core.js            "banco", horário, Pix (BR Code), WhatsApp, utilidades
js/client.js          site do cliente
js/admin.js           painel do dono
js/main.js            rotas (#admin)
sw.js, manifest       PWA
supabase/schema.sql   banco de produção (Supabase)
api/whatsapp/send.mjs  envio pela API oficial do WhatsApp (opcional, pago; o painel usa o envio grátis)
```

## Limitações desta versão (e como resolver em produção)
Nesta demonstração os dados ficam **no navegador** (localStorage). Por isso o pedido feito num celular não aparece no painel aberto em outro aparelho. Para produção:
1. Criar um projeto no **Supabase** e rodar `supabase/schema.sql`.
2. Trocar `DB.load/DB.save` (em `js/core.js`) e a gravação do pedido (`placeOrder` em `js/client.js`) por chamadas ao Supabase; usar o Realtime na tabela `orders` para o painel.
3. Login do painel pelo **Supabase Auth** (e-mail e senha do dono) no lugar da senha de demonstração.
4. Fotos no **Supabase Storage**.
5. Envio automático: configurar a **WhatsApp Cloud API** (número comercial verificado + modelo aprovado) e publicar `api/whatsapp/send.mjs` como função de servidor com agendamento diário.
6. Cartão online / Pix com confirmação automática: conta no **Mercado Pago** (Checkout Pro ou API de Pagamentos).

## Publicar de graça (GitHub + Vercel)
1. Suba esta pasta para um repositório no GitHub.
2. Em vercel.com, entre com o GitHub, clique em "Add New → Project", escolha o repositório e clique em "Deploy" (não precisa configurar nada).
3. O site fica em um endereço como `tempero-e-sabor.vercel.app`. Coloque esse link no painel em "Loja e entrega → Link do site".
