# Privacy Policy — Call dos Cria

Last updated: 2026-12-29

**Call dos Cria** is a small-group voice, video and screen-sharing desktop application. It does not require an account and is designed to collect as little data as possible.

## What the app stores on your computer

Only local preferences saved by Electron in the application's user data directory:

- Nickname and last room code (convenience)
- Selected microphone, speaker output, volume and mic sensitivity levels
- Optional custom signaling server URL and optional TURN server settings (only if you enter them)

These preferences stay on your device. They are not uploaded to any analytics, advertising or telemetry service. The application contains no telemetry, crash reporting, tracking cookies or analytics SDKs.

## What passes through the signaling server

The public Socket.io signaling server (`https://call-dos-cria-2.onrender.com`) relays only the information necessary to establish a peer-to-peer WebRTC call:

- Room code, a random socket ID and the nickname you typed (in memory only; removed when you leave the room or disconnect)
- WebRTC SDP offers/answers and ICE candidates, forwarded to the specific peer you are connecting to
- Media state flags (muted / camera / screen sharing / deafened) broadcast to the room

No message contents, recordings, contacts or account credentials are stored. Room state exists only in server memory and is deleted as soon as the room is empty.

## Audio, video and screen sharing

Media streams are sent **peer-to-peer** (WebRTC mesh) directly between participants in the same room. They are not recorded or relayed through a media server by this application. If you configure a TURN server, relay traffic goes through the TURN server you chose.

## Third-party STUN servers

By default the app uses Google's public STUN servers (`stun:stun.l.google.com:19302`, `stun:stun1.l.google.com:19302`) only to discover IP candidates for WebRTC. Google's privacy policy applies to those requests.

## Code signing

Windows releases of this project use the **SignPath Foundation** free open-source code signing service once the project is approved.

## Contact

For privacy questions, open an issue at https://github.com/gabriel1z22/call-dos-criaa-27/issues.
