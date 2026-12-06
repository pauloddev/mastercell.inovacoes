# Painel de administração (Pages CMS)

1. Entre em https://app.pagescms.org com o GitHub e abra o repositório `pauloddev/mastercellinovacoes`.
2. **Página inicial**: seções (arraste para mudar a ordem, adicione ou exclua), menu e rodapé.
3. **Configurações gerais**: logos, WhatsApp, mensagens prontas, endereço/mapa, Google e cores.
4. Ao salvar, o painel faz o commit e o Vercel publica sozinho em cerca de 1 minuto.

Fotos novas: o site enquadra tudo em 4:5 e cria a versão leve automaticamente.
Vídeos: envie em .mp4 (até ~50 MB; o GitHub limita arquivos grandes).
O `index.html` é gerado no build por `scripts/render.mjs` a partir de `content/*.json`.
