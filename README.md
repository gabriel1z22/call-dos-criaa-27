# Call dos Cria

Aplicativo desktop leve para **Windows** (Electron) de voz, vídeo e compartilhamento de tela em grupo pequeno, com interface escura inspirada no Discord e identidade verde. Sem login: basta um apelido e um código de sala.

## Funcionalidades

- Entrar/criar sala por código (sem cadastro), apelido salvo localmente
- Voz em grupo via **WebRTC mesh/P2P** (ideal para ~6–8 pessoas)
- Vídeo por câmera e **compartilhamento de tela/janela** (com seletor de fontes no Electron)
- **Botão "Expandir"** por compartilhamento: abre a tela de um participante específico em destaque, com modo tela cheia e `Esc` para fechar — funciona mesmo com várias pessoas compartilhando ao mesmo tempo
- Controles de microfone (mute), ensurdecer (deafen), câmera e parar compartilhamento
- Seletor de microfone e de saída de áudio (`setSinkId`)
- **Volume do alto-falante**, volume do microfone (ganho WebAudio), sensibilidade do microfone e medidor de nível
- Indicador visual de quem está falando (destaque verde)
- Lista de participantes e cópia rápida do código da sala
- Configurações avançadas opcionais: URL do servidor de sinalização e **TURN** (STUN público já habilitado)
- Reconexão automática e dica de aquecimento do servidor (`Render` free tier)

## Stack

- **Electron 33** + **React 18** + **Vite 6** + **Tailwind CSS 3**
- **WebRTC** (P2P/mesh) para mídia
- **Node.js + Socket.io 4** para sinalização por sala (`server/`)
- **electron-builder 25** para gerar instalador NSIS e executável portátil (`.exe`)

## Estrutura

```text
.
├── electron/       # processo principal + preload (captura de tela, permissões, IPC)
├── server/         # servidor de sinalização Socket.io (deploy separado no Render)
├── src/            # app React (UI, hooks WebRTC, preferências)
├── build/          # ícone e recursos do instalador
├── LICENSE         # MIT
└── package.json
```

## Requisitos

- Node.js 18+ (recomendado 20+)
- npm
- Windows para gerar os `.exe`

## Rodar em desenvolvimento

```bash
npm install
cd server && npm install && cd ..
```

Terminal 1 — servidor de sinalização:

```bash
npm run dev:server
```

Terminal 2 — app Electron + Vite:

```bash
npm run dev
```

Por padrão o app aponta para o servidor público `https://call-dos-cria-2.onrender.com` (configure outra URL no ícone de engrenagem da tela de entrada, se quiser testar local em `http://localhost:3001`).

## Gerar o instalador Windows

```bash
npm run build
npx electron-builder --win portable nsis
```

> Em ambientes sem privilégio para criar symlinks do `winCodeSign`, use:
> `$env:CSC_IDENTITY_AUTO_DISCOVERY='false'; npx electron-builder --win portable nsis --config.win.signAndEditExecutable=false`
> Instalação silenciosa do NSIS: `Call dos Cria-Setup-<versão>-x64.exe /S`

O pacote NSIS inclui `resources/app.asar` e uma pasta `codigo-fonte/` com os fontes do projeto.

## Servidor de sinalização (Render)

A pasta `server/` é independente e pronta para deploy (ex.: **Render Web Service**, `npm start`, porta via `PORT`). O endpoint `/health` responde `{"ok":true,"service":"call-dos-cria-signaling",...}`.

## Assinatura de código (Authenticode)

O projeto é open-source sob licença MIT, o que permite solicitar assinatura gratuita via **SignPath Free for Open Source** (ou **Certum Code Signing for Open Source**) e eliminar o aviso do SmartScreen do Windows após a aprovação do projeto e acúmulo de reputação.

## Licença

[MIT](./LICENSE) — veja `LICENSE` para detalhes.
