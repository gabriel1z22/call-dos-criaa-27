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

## Download

- **Instalador Windows (v0.2.3):** [Call.dos.Cria-Setup-0.2.3-x64.exe](https://github.com/gabriel1z22/call-dos-criaa-27/releases/download/v0.2.3/Call.dos.Cria-Setup-0.2.3-x64.exe)
- **Página de releases:** https://github.com/gabriel1z22/call-dos-criaa-27/releases
- **Política de privacidade:** [PRIVACY.md](./PRIVACY.md)
- Instalação silenciosa: `Call dos Cria-Setup-0.2.3-x64.exe /S` (desinstalação pelo Painel de Controle ou `Appwiz.cpl`)

This project uses the **SignPath Foundation** for free open-source code signing of Windows releases (application submitted; signed binaries will be published here after project approval and signature verification).

## Assinatura de código (Authenticode)

O projeto é open-source sob licença MIT, o que permite solicitar assinatura gratuita via **SignPath Foundation** ([signpath.org/apply](https://signpath.org/apply)) e eliminar o aviso do SmartScreen do Windows após a aprovação do projeto e acúmulo de reputação.

Requisitos do SignPath Foundation para projetos OSS (conforme [termos](https://signpath.org/terms)): repositório público, licença OSI aprovada, sem malware nem código proprietário, projeto ativamente mantido, **versão já publicada** na forma em que será assinada (`Release` do GitHub com o instalador), funcionalidades documentadas na página de download e MFA ativo no GitHub e no SignPath.

O workflow [`.github/workflows/release.yml`](./.github/workflows/release.yml) compila o instalador no GitHub Actions e envia o artifact ao SignPath quando aprovado. Após a aprovação, configure no repositório:

- Secret: `SIGN_PATH_API_TOKEN`
- Variables: `SIGN_PATH_ORGANIZATION_ID`, `SIGN_PATH_PROJECT_SLUG`, `SIGN_PATH_SIGNING_POLICY_SLUG`, `SIGN_PATH_ARTIFACT_CONFIGURATION_SLUG`

Depois disso, dispare o workflow (ou faça push de uma tag `v*`) e baixe o instalador assinado em **Artifacts** (verifique com `Get-AuthenticodeSignature`).

## Licença

[MIT](./LICENSE) — veja `LICENSE` para detalhes.
