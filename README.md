# AVENTOR GPS: site oficial

O mapa do aplicativo sai da tela do celular e vira uma cidade em 3D, com rota, avisos, amigo, tacógrafo e o Robô AVENTOR.

- `index.html` e `estilo.css`: textos e visual
- `fonte/app.js`: rolagem, câmera, hora do dia, avisos, buzina, robô e link do botão (`LINK_DOWNLOAD`)
- `fonte/cidade.js`: ruas, prédios, árvores e monumentos
- `fonte/robo.js`: a cara animada do robô, a mesma do aplicativo (v0.111)
- `paris.js`: ruas e prédios tirados do mapa do aplicativo (© OpenStreetMap), gerado por `fonte/mapa/`
- `gps.mp4`: o aplicativo v0.111 de verdade navegando em Paris, gravado quadro a quadro
- `site.js`: arquivo pronto, gerado por `npm install && npm run montar`

Versões guardadas: `viagem-3d` (estrada) e `blocos-3d` (blocos de luz, no ar até 30/12/2026).
