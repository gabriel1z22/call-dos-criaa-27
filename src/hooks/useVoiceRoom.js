import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getLocalStream, getDisplayStream, stopStream } from '../lib/media';

const DEFAULT_ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

function parseTurnUrls(input) {
  if (!input) return [];
  return String(input)
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function getSenderForKind(pc, kind) {
  // Primeiro procura sender com track do tipo; depois transceiver cujo receiver seja do tipo
  // (transceivers são criados sempre no setup, mesmo sem track local ainda)
  return (
    pc.getSenders().find((s) => s.track?.kind === kind) ||
    pc.getTransceivers().find((t) => t.receiver?.track?.kind === kind || t.sender?.track?.kind === kind)?.sender ||
    null
  );
}

function buildIceServers(turnConfig) {
  const servers = [...DEFAULT_ICE_SERVERS];
  if (turnConfig?.enabled) {
    const urls = parseTurnUrls(turnConfig.urls);
    if (urls.length) {
      const turnServer = { urls };
      if (turnConfig.username) turnServer.username = turnConfig.username;
      if (turnConfig.credential) turnServer.credential = turnConfig.credential;
      servers.push(turnServer);
    }
  }
  return servers;
}

const CONNECT_TIMEOUT_MS = 60000;

function makeId() {
  return Math.random().toString(36).slice(2, 8);
}

export function createRoomCode() {
  const a = Math.random().toString(36).slice(2, 6);
  const b = Math.random().toString(36).slice(2, 6);
  return `${a}-${b}`;
}

export function useVoiceRoom() {
  const [status, setStatus] = useState('idle'); // idle | connecting | connected | error
  const [usingTurn, setUsingTurn] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [selfId, setSelfId] = useState('');
  const [peers, setPeers] = useState([]); // {id, nickname, stream, audioEnabled, videoEnabled, screenSharing, deafened, speaking}
  const [localStream, setLocalStream] = useState(null);
  const [localScreenStream, setLocalScreenStream] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [screenSharing, setScreenSharing] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [localMicLevel, setLocalMicLevel] = useState(0); // 0-100
  const [micSensitivity, setMicSensitivity] = useState(65); // 0-100 (maior = mais sensível)
  const [micVolume, setMicVolume] = useState(100); // 0-100

  const socketRef = useRef(null);
  const peersRef = useRef(new Map()); // peerId -> { pc, nickname, stream, screenStream, audioEnabled, videoEnabled, screenSharing, deafened, makingOffer, ignoreOffer }
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const audioEnabledRef = useRef(true);
  const videoEnabledRef = useRef(false);
  const deafenedRef = useRef(false);
  const screenSharingRef = useRef(false);
  const localAudioContextRef = useRef(null);
  const localAnalyserCleanupRef = useRef(null);
  const remoteAnalysersRef = useRef(new Map()); // peerId -> cleanup
  const nicknameRef = useRef('');
  const manualLeaveRef = useRef(false);
  const joinedRoomRef = useRef(false);
  const lastJoinPayloadRef = useRef(null);
  const wakeHintTimerRef = useRef(null);
  const statusRef = useRef('idle');
  const micSensitivityRef = useRef(65);
  const micVolumeRef = useRef(100);
  const micGainNodeRef = useRef(null);
  const micSourceNodeRef = useRef(null);
  const micGainDestRef = useRef(null);
  const micRawTrackRef = useRef(null);
  const placeholderVideoTrackRef = useRef(null);
  const turnConfigRef = useRef({ enabled: false, urls: '', username: '', credential: '' });

  // Trilha de vídeo "coringa" (1fps, 16x16) mantém a m-line de vídeo ativa
  // (a=sendrecv) desde o primeiro offer. Assim, trocar para câmera ou tela com
  // replaceTrack() funciona sem renegociar SDP — o outro lado recebe os quadros
  // imediatamente, mesmo sem câmera ligada ao entrar na sala.
  const getPlaceholderVideoTrack = useCallback(() => {
    if (placeholderVideoTrackRef.current?.readyState === 'live') {
      return placeholderVideoTrackRef.current;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#1e1f22';
        ctx.fillRect(0, 0, 16, 16);
      }
      const track = canvas.captureStream(1).getVideoTracks()[0] || null;
      placeholderVideoTrackRef.current = track;
      return track;
    } catch {
      return null;
    }
  }, []);

  const releasePlaceholderVideoTrack = useCallback(() => {
    try { placeholderVideoTrackRef.current?.stop(); } catch {}
    placeholderVideoTrackRef.current = null;
  }, []);

  const setMicSensitivityValue = useCallback((value) => {
    const n = Number(value);
    const clamped = Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 65;
    micSensitivityRef.current = clamped;
    setMicSensitivity(clamped);
  }, []);

  const applyMicVolume = useCallback((value) => {
    const n = Number(value);
    const clamped = Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 100;
    micVolumeRef.current = clamped;
    setMicVolume(clamped);
    if (micGainNodeRef.current) {
      try { micGainNodeRef.current.gain.value = clamped / 100; } catch {}
    }
  }, []);

  const cleanupMicPipeline = useCallback(() => {
    try { micSourceNodeRef.current?.disconnect(); } catch {}
    try { micGainNodeRef.current?.disconnect(); } catch {}
    micSourceNodeRef.current = null;
    micGainNodeRef.current = null;
    micGainDestRef.current = null;
    if (micRawTrackRef.current) {
      try { micRawTrackRef.current.stop(); } catch {}
      micRawTrackRef.current = null;
    }
  }, []);

  const createProcessedMicTrack = useCallback((rawTrack) => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !rawTrack) return { track: rawTrack, usedWebAudio: false };

    let ctx = localAudioContextRef.current;
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      localAudioContextRef.current = ctx;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // limpa pipeline anterior (sem parar o raw track aqui; caller decide)
    try { micSourceNodeRef.current?.disconnect(); } catch {}
    try { micGainNodeRef.current?.disconnect(); } catch {}

    const source = ctx.createMediaStreamSource(new MediaStream([rawTrack]));
    const gain = ctx.createGain();
    gain.gain.value = micVolumeRef.current / 100;
    const dest = ctx.createMediaStreamDestination();
    source.connect(gain);
    gain.connect(dest);

    micSourceNodeRef.current = source;
    micGainNodeRef.current = gain;
    micGainDestRef.current = dest;
    micRawTrackRef.current = rawTrack;

    const processedTrack = dest.stream.getAudioTracks()[0] || rawTrack;
    // preserva enabled atual
    processedTrack.enabled = audioEnabledRef.current;
    // se o track original parar, paramos o processado também
    rawTrack.addEventListener('ended', () => {
      try { if (processedTrack !== rawTrack) processedTrack.stop(); } catch {}
    });
    return { track: processedTrack, usedWebAudio: processedTrack !== rawTrack };
  }, []);

  const setStatusSafe = useCallback((next) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const syncPeersState = useCallback(() => {
    const list = Array.from(peersRef.current.entries()).map(([id, p]) => ({
      id,
      nickname: p.nickname || 'Convidado',
      stream: p.stream || null,
      screenStream: p.screenStream || null,
      audioEnabled: p.audioEnabled !== false,
      videoEnabled: !!p.videoEnabled,
      screenSharing: !!p.screenSharing,
      deafened: !!p.deafened,
      speaking: !!p.speaking,
    }));
    // ordena por nome para estabilidade
    list.sort((a, b) => a.nickname.localeCompare(b.nickname));
    setPeers(list);
  }, []);

  const emitMediaState = useCallback(() => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;
    socket.emit('peer-media-state', {
      audioEnabled: audioEnabledRef.current,
      videoEnabled: videoEnabledRef.current,
      screenSharing: screenSharingRef.current,
      deafened: deafenedRef.current,
    });
  }, []);

  const attachSpeakingMonitor = useCallback((stream, onChange, options = {}) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || !stream) return () => {};
      const audioTracks = stream.getAudioTracks();
      if (!audioTracks.length) return () => {};

      let ctx = localAudioContextRef.current;
      if (!ctx || ctx.state === 'closed') {
        ctx = new AudioCtx();
        localAudioContextRef.current = ctx;
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const source = ctx.createMediaStreamSource(new MediaStream(audioTracks));
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.6;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let raf = 0;
      let last = false;
      let holdUntil = 0;

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;

        if (typeof options.onLevel === 'function') {
          options.onLevel(avg);
        }

        let threshold = 18;
        if (typeof options.getThreshold === 'function') {
          const t = Number(options.getThreshold());
          if (Number.isFinite(t)) threshold = t;
        } else if (Number.isFinite(options.threshold)) {
          threshold = Number(options.threshold);
        }
        const holdMs = Number.isFinite(options.holdMs) ? options.holdMs : 150;
        const now = performance.now();

        let speaking = last;
        if (avg >= threshold) {
          speaking = true;
          holdUntil = now + holdMs;
        } else if (last && now < holdUntil) {
          speaking = true;
        } else {
          speaking = false;
        }

        if (speaking !== last) {
          last = speaking;
          onChange(speaking);
        }
        raf = requestAnimationFrame(tick);
      };
      tick();

      return () => {
        cancelAnimationFrame(raf);
        try { source.disconnect(); } catch {}
        try { analyser.disconnect(); } catch {}
      };
    } catch {
      return () => {};
    }
  }, []);

  const attachRemoteSpeakingMonitor = useCallback((peerId, stream) => {
    // limpa anterior
    const prev = remoteAnalysersRef.current.get(peerId);
    if (prev) prev();
    const cleanup = attachSpeakingMonitor(stream, (speaking) => {
      const p = peersRef.current.get(peerId);
      if (!p) return;
      p.speaking = speaking;
      syncPeersState();
    });
    remoteAnalysersRef.current.set(peerId, cleanup);
  }, [attachSpeakingMonitor, syncPeersState]);

  const cleanupPeer = useCallback((peerId) => {
    const p = peersRef.current.get(peerId);
    if (!p) return;
    try { p.pc?.close(); } catch {}
    const ra = remoteAnalysersRef.current.get(peerId);
    if (ra) ra();
    remoteAnalysersRef.current.delete(peerId);
    peersRef.current.delete(peerId);
    syncPeersState();
  }, [syncPeersState]);

  const closeAllPeers = useCallback(() => {
    for (const peerId of Array.from(peersRef.current.keys())) {
      cleanupPeer(peerId);
    }
  }, [cleanupPeer]);

  const createPeerConnection = useCallback((peerId, nickname, initiator) => {
    if (peersRef.current.has(peerId)) return peersRef.current.get(peerId).pc;

    const iceServers = buildIceServers(turnConfigRef.current);
    setUsingTurn(iceServers.some((s) => (Array.isArray(s.urls) ? s.urls : [s.urls]).some((u) => String(u).toLowerCase().startsWith('turn'))));
    const pc = new RTCPeerConnection({ iceServers });
    const entry = {
      pc,
      nickname: nickname || 'Convidado',
      stream: null,
      screenStream: null,
      audioEnabled: true,
      videoEnabled: false,
      screenSharing: false,
      deafened: false,
      speaking: false,
      makingOffer: false,
      ignoreOffer: false,
      pendingCandidates: [],
    };
    peersRef.current.set(peerId, entry);

    // Adiciona tracks locais e garante SEMPRE um sender de vídeo ativo (coringa
    // quando a câmera está desligada). Sem um sender com track, o Chrome negocia
    // a m-line de vídeo como recvonly/inactive e o replaceTrack() posterior não
    // entrega quadros ao outro lado (tela preta / sem vídeo).
    const ls = localStreamRef.current;
    const localKinds = new Set();
    if (ls) {
      for (const track of ls.getTracks()) {
        pc.addTrack(track, ls);
        localKinds.add(track.kind);
      }
    }
    if (!localKinds.has('audio')) {
      pc.addTransceiver('audio', { direction: 'sendrecv' });
    }
    if (!localKinds.has('video')) {
      const placeholder = getPlaceholderVideoTrack();
      if (placeholder) {
        pc.addTrack(placeholder, new MediaStream([placeholder]));
      } else {
        pc.addTransceiver('video', { direction: 'sendrecv' });
      }
    }

    pc.onicecandidate = (e) => {
      if (e.candidate && socketRef.current) {
        socketRef.current.emit('signal', {
          to: peerId,
          data: { type: 'ice', candidate: e.candidate },
        });
      }
    };

    pc.ontrack = (e) => {
      const p = peersRef.current.get(peerId);
      if (!p || !e.track) return;
      // Mantém UM stream agregado estável (áudio + vídeo), independentemente de
      // cada m-line vir com msid próprio ou sem stream. Isso evita trocar o
      // srcObject dos elementos <audio>/<video> e perder trilhas ao negociar.
      if (!p.stream) p.stream = new MediaStream();
      if (!p.stream.getTracks().some((t) => t.id === e.track.id)) {
        for (const old of p.stream.getTracks()) {
          if (old.kind === e.track.kind) p.stream.removeTrack(old);
        }
        p.stream.addTrack(e.track);
      }
      attachRemoteSpeakingMonitor(peerId, p.stream);
      syncPeersState();
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log('[pc] state', peerId, state);
      if (state === 'failed') {
        // tenta ICE restart simples (apenas lado iniciador)
        if (initiator) {
          (async () => {
            try {
              const offer = await pc.createOffer({ iceRestart: true, offerToReceiveAudio: true, offerToReceiveVideo: true });
              await pc.setLocalDescription(offer);
              socketRef.current?.emit('signal', { to: peerId, data: { type: 'sdp', sdp: pc.localDescription } });
            } catch (e) {
              console.warn('ice restart failed', e);
            }
          })();
        }
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log('[pc] ice', peerId, pc.iceConnectionState);
    };

    // Negociação é sempre explícita (makeOfferTo / ICE restart), nunca implícita:
    // os transceivers de áudio e vídeo já são criados aqui, então trocar de track
    // (câmera <-> tela) usa replaceTrack sem renegociar SDP. Isso evita glare e
    // o erro "order of m-lines in subsequent offer doesn't match".
    pc.onnegotiationneeded = null;

    syncPeersState();
    return pc;
  }, [attachRemoteSpeakingMonitor, getPlaceholderVideoTrack, syncPeersState]);

  const makeOfferTo = useCallback(async (peerId) => {
    const p = peersRef.current.get(peerId);
    if (!p) return;
    const pc = p.pc;
    if (pc.signalingState !== 'stable' || p.makingOffer) return;
    p.makingOffer = true;
    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      socketRef.current?.emit('signal', {
        to: peerId,
        data: { type: 'sdp', sdp: pc.localDescription },
      });
    } catch (err) {
      console.error('makeOfferTo error', err);
    } finally {
      p.makingOffer = false;
    }
  }, []);

  const handleSignal = useCallback(async ({ from, data, nickname }) => {
    if (!from || !data) return;
    let p = peersRef.current.get(from);
    if (!p) {
      // Pode chegar sinal antes de termos criado o peer (caso edge). Criamos como não-initiator.
      createPeerConnection(from, nickname || 'Convidado', false);
      p = peersRef.current.get(from);
    }
    if (!p) return;
    const pc = p.pc;

    try {
      if (data.type === 'sdp') {
        const desc = data.sdp;
        const offerCollision = desc.type === 'offer' && (p.makingOffer || pc.signalingState !== 'stable');
        // Estratégia "polite peer": quem tem o maior socketId cede (rollback) em glare
        const myId = socketRef.current?.id || '';
        const polite = myId > from;
        p.ignoreOffer = !polite && offerCollision;
        if (p.ignoreOffer) return;

        if (offerCollision) {
          await pc.setLocalDescription({ type: 'rollback' });
        }

        await pc.setRemoteDescription(desc);
        // drena candidatos pendentes
        for (const c of p.pendingCandidates || []) {
          try { await pc.addIceCandidate(c); } catch {}
        }
        p.pendingCandidates = [];

        if (desc.type === 'offer') {
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socketRef.current?.emit('signal', {
            to: from,
            data: { type: 'sdp', sdp: pc.localDescription },
          });
        }
      } else if (data.type === 'ice') {
        const candidate = data.candidate;
        if (!candidate) return;
        if (pc.remoteDescription && pc.remoteDescription.type) {
          try {
            await pc.addIceCandidate(candidate);
          } catch (err) {
            if (!p.ignoreOffer) console.warn('addIceCandidate error', err);
          }
        } else {
          p.pendingCandidates = p.pendingCandidates || [];
          p.pendingCandidates.push(candidate);
        }
      }
    } catch (err) {
      console.error('handleSignal error', err);
    }
  }, [createPeerConnection]);

  const clearWakeHint = useCallback(() => {
    if (wakeHintTimerRef.current) {
      clearTimeout(wakeHintTimerRef.current);
      wakeHintTimerRef.current = null;
    }
  }, []);

  const leaveRoom = useCallback(() => {
    manualLeaveRef.current = true;
    joinedRoomRef.current = false;
    clearWakeHint();
    setUsingTurn(false);

    const socket = socketRef.current;
    try { socket?.emit('leave-room'); } catch {}
    try { socket?.removeAllListeners(); } catch {}
    try { socket?.disconnect(); } catch {}
    socketRef.current = null;

    closeAllPeers();
    releasePlaceholderVideoTrack();

    if (localAnalyserCleanupRef.current) {
      localAnalyserCleanupRef.current();
      localAnalyserCleanupRef.current = null;
    }
    cleanupMicPipeline();
    if (localAudioContextRef.current) {
      try { localAudioContextRef.current.close(); } catch {}
      localAudioContextRef.current = null;
    }

    stopStream(localStreamRef.current);
    stopStream(screenStreamRef.current);
    localStreamRef.current = null;
    screenStreamRef.current = null;
    setLocalStream(null);
    setLocalScreenStream(null);
    setScreenSharing(false);
    screenSharingRef.current = false;
    setLocalSpeaking(false);
    setLocalMicLevel(0);
    setAudioEnabled(true);
    audioEnabledRef.current = true;
    setVideoEnabled(false);
    videoEnabledRef.current = false;
    setDeafened(false);
    deafenedRef.current = false;
    setStatusSafe('idle');
    setRoomCode('');
    setSelfId('');
    setPeers([]);
    setError('');
    setStatusMessage('');
  }, [cleanupMicPipeline, clearWakeHint, closeAllPeers, releasePlaceholderVideoTrack, setStatusSafe]);

  const joinRoom = useCallback(async ({ roomCode: inputCode, nickname, serverUrl, audioDeviceId, turnConfig }) => {
    setError('');
    setStatusSafe('connecting');
    setStatusMessage('Conectando ao servidor...');
    nicknameRef.current = nickname || 'Convidado';
    manualLeaveRef.current = false;
    joinedRoomRef.current = false;
    turnConfigRef.current = turnConfig || { enabled: false, urls: '', username: '', credential: '' };
    const hasTurn = !!(turnConfigRef.current.enabled && parseTurnUrls(turnConfigRef.current.urls).length);
    setUsingTurn(hasTurn);
    lastJoinPayloadRef.current = { roomCode: inputCode, nickname, serverUrl, audioDeviceId, turnConfig: turnConfigRef.current };

    // limpa sessão anterior (se houver)
    try { socketRef.current?.removeAllListeners(); socketRef.current?.disconnect(); } catch {}
    socketRef.current = null;
    closeAllPeers();
    releasePlaceholderVideoTrack();
    // limpa mídia anterior (caso retry após erro)
    if (localAnalyserCleanupRef.current) { try { localAnalyserCleanupRef.current(); } catch {} localAnalyserCleanupRef.current = null; }
    stopStream(localStreamRef.current);
    stopStream(screenStreamRef.current);
    localStreamRef.current = null;
    screenStreamRef.current = null;
    setLocalStream(null);
    setLocalScreenStream(null);

    // Mostra dica de "acordando servidor" após alguns segundos (Render free tier)
    clearWakeHint();
    wakeHintTimerRef.current = setTimeout(() => {
      if (statusRef.current === 'connecting' && !joinedRoomRef.current) {
        setStatusMessage('Acordando servidor... (pode levar até 50s na primeira entrada)');
      }
    }, 4000);

    try {
      // "Acorda" o servidor em paralelo (Render free tier) sem bloquear o resto.
      const healthBase = String(serverUrl || '').replace(/\/$/, '');
      fetch(`${healthBase}/health`, { mode: 'cors', cache: 'no-store' }).catch(() => {});

      // 1) Mídia local + 2) Socket em paralelo para reduzir tempo de entrada.
      // Começa a captura do microfone enquanto o socket conecta (economiza tempo).
      const micPromise = getLocalStream({ audio: true, video: false, audioDeviceId });

      const socket = io(serverUrl, {
        transports: ['websocket', 'polling'],
        timeout: 15000,
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1500,
        reconnectionDelayMax: 4000,
        randomizationFactor: 0.2,
      });
      socketRef.current = socket;

      socket.on('connect_error', (err) => {
        console.error('socket connect_error', err);
        if (manualLeaveRef.current) return;
        // Durante o aquecimento do Render, erros de conexão podem acontecer antes de conectar.
        if (!joinedRoomRef.current) {
          setStatusSafe('connecting');
          setStatusMessage('Acordando servidor... (pode levar até 50s na primeira entrada)');
          return;
        }
        setError('Conexão com o servidor instável. Tentando reconectar...');
      });

      socket.on('reconnect_attempt', (attempt) => {
        if (manualLeaveRef.current) return;
        setStatusSafe('connecting');
        setStatusMessage(`Tentando reconectar ao servidor... (${attempt}/10)`);
      });

      socket.on('reconnect_failed', () => {
        if (manualLeaveRef.current) return;
        setError('Não foi possível reconectar ao servidor. Verifique sua internet ou tente novamente.');
        setStatusMessage('');
        setStatusSafe('error');
      });

      socket.on('disconnect', (reason) => {
        console.log('socket disconnected', reason);
        if (manualLeaveRef.current) return;
        if (reason === 'io server disconnect') {
          // servidor desconectou; tenta reconectar manualmente
          socket.connect();
        }
        if (joinedRoomRef.current) {
          setStatusSafe('connecting');
          setStatusMessage('Conexão caiu. Tentando reconectar...');
          setError('');
        }
      });

      socket.on('peer-joined', async ({ peerId, nickname: peerName }) => {
        if (!peerId || peerId === socket.id) return;
        // Alguém entrou depois de mim: eu crio a conexão e envio oferta
        createPeerConnection(peerId, peerName, true);
        await makeOfferTo(peerId);
      });

      socket.on('peer-left', ({ peerId }) => {
        cleanupPeer(peerId);
      });

      socket.on('signal', handleSignal);

      socket.on('peer-media-state', ({ peerId, audioEnabled: a, videoEnabled: v, screenSharing: s, deafened: d }) => {
        const p = peersRef.current.get(peerId);
        if (!p) return;
        p.audioEnabled = a !== false;
        p.videoEnabled = !!v;
        p.screenSharing = !!s;
        p.deafened = !!d;
        syncPeersState();
      });

      socket.on('connect', async () => {
        if (manualLeaveRef.current) return;
        // Se já estávamos na sala e reconectou, reentra na sala e refaz conexões
        if (joinedRoomRef.current) {
          setStatusSafe('connecting');
          setStatusMessage('Reconectado ao servidor. Reentrando na sala...');
          try {
            socket.emit('join-room', { roomCode: lastJoinPayloadRef.current?.roomCode || inputCode, nickname: nicknameRef.current }, async (resp) => {
              if (!resp?.ok) {
                setError(resp?.error || 'Falha ao reentrar na sala.');
                setStatusSafe('error');
                setStatusMessage('');
                return;
              }
              setSelfId(resp.selfId);
              setRoomCode(resp.roomCode);
              closeAllPeers();
              for (const peer of resp.peers || []) {
                createPeerConnection(peer.id, peer.nickname, true);
                await makeOfferTo(peer.id);
              }
              setStatusSafe('connected');
              setStatusMessage('');
              setError('');
              emitMediaState();
            });
          } catch (e) {
            console.error('rejoin error', e);
          }
        }
      });

      const socketConnectPromise = new Promise((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(new Error('Timeout ao conectar ao servidor. Ele pode estar acordando; tente "Reconectar".'));
        }, CONNECT_TIMEOUT_MS);

        const onConnect = () => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve();
        };
        const onFatal = (err) => {
          // não rejeita em erros transitórios; socket.io vai tentar reconectar
          console.warn('connect attempt error:', err?.message || err);
        };
        const cleanup = () => {
          clearTimeout(timer);
          socket.off('connect', onConnect);
          socket.off('connect_error', onFatal);
        };

        socket.on('connect', onConnect);
        socket.on('connect_error', onFatal);

        if (socket.connected) onConnect();
      });

      // Aguarda socket + microfone em paralelo (entrada mais rápida).
      setStatusMessage('Conectando ao servidor...');
      let rawStream;
      try {
        [, rawStream] = await Promise.all([socketConnectPromise, micPromise]);
      } catch (e) {
        // Evita vazar stream do microfone se a conexão falhar enquanto a captura ainda estava em andamento.
        micPromise.then((s) => { try { stopStream(s); } catch {} }).catch(() => {});
        throw e;
      }
      const rawAudioTrack = rawStream.getAudioTracks()[0] || null;
      cleanupMicPipeline();
      const processed = rawAudioTrack ? createProcessedMicTrack(rawAudioTrack) : { track: null, usedWebAudio: false };
      const audioTrack = processed.track || rawAudioTrack;
      if (audioTrack) audioTrack.enabled = true;

      const stream = new MediaStream(audioTrack ? [audioTrack] : []);
      localStreamRef.current = stream;
      setLocalStream(stream);
      setAudioEnabled(true);
      audioEnabledRef.current = true;
      setVideoEnabled(false);
      videoEnabledRef.current = false;

      // Monitor de fala local
      if (localAnalyserCleanupRef.current) localAnalyserCleanupRef.current();
      localAnalyserCleanupRef.current = attachSpeakingMonitor(stream, (speaking) => {
        setLocalSpeaking(speaking);
      }, {
        getThreshold: () => 52 - (micSensitivityRef.current * 0.4), // 0-100 -> ~52..12
        holdMs: 180,
        onLevel: (avg) => setLocalMicLevel(Math.min(100, Math.round((avg / 60) * 100))),
      });

      clearWakeHint();
      setStatusMessage('Entrando na sala...');

      const joinResp = await new Promise((resolve) => {
        socket.emit('join-room', { roomCode: inputCode, nickname }, (resp) => resolve(resp));
        // fallback caso servidor não responda
        setTimeout(() => resolve({ ok: false, error: 'Servidor não respondeu ao entrar na sala.' }), 15000);
      });

      if (!joinResp?.ok) {
        throw new Error(joinResp?.error || 'Falha ao entrar na sala.');
      }

      joinedRoomRef.current = true;
      setSelfId(joinResp.selfId);
      setRoomCode(joinResp.roomCode);
      setStatusSafe('connected');
      setStatusMessage('');
      emitMediaState();

      // Conecta com peers já existentes (eu sou o newcomer => inicio ofertas)
      for (const peer of joinResp.peers || []) {
        createPeerConnection(peer.id, peer.nickname, true);
        // pequena espera para garantir ordem
        await makeOfferTo(peer.id);
      }
    } catch (err) {
      console.error('joinRoom error', err);
      clearWakeHint();
      setError(err?.message || 'Erro ao iniciar chamada.');
      setStatusSafe('error');
      setStatusMessage('');
      try { socketRef.current?.removeAllListeners(); socketRef.current?.disconnect(); } catch {}
      socketRef.current = null;
      stopStream(localStreamRef.current);
      localStreamRef.current = null;
      setLocalStream(null);
    }
  }, [attachSpeakingMonitor, cleanupPeer, clearWakeHint, closeAllPeers, createPeerConnection, emitMediaState, handleSignal, makeOfferTo, releasePlaceholderVideoTrack, setStatusSafe, syncPeersState]);

  const toggleAudio = useCallback(() => {
    const ls = localStreamRef.current;
    const next = !audioEnabledRef.current;
    audioEnabledRef.current = next;
    setAudioEnabled(next);
    if (ls) ls.getAudioTracks().forEach((t) => (t.enabled = next));
    emitMediaState();
  }, [emitMediaState]);

  const toggleDeafened = useCallback(() => {
    const next = !deafenedRef.current;
    deafenedRef.current = next;
    setDeafened(next);
    // aplica mute nos elementos remotos via estado (App repassa), e também tenta aplicar em streams existentes
    emitMediaState();
  }, [emitMediaState]);

  const toggleVideo = useCallback(async () => {
    const ls = localStreamRef.current;
    if (!ls) return;
    const turningOn = !videoEnabledRef.current;

    try {
      if (turningOn) {
        // Se já existe track de vídeo (caso raro), apenas reativa
        let videoTrack = ls.getVideoTracks()[0];
        if (!videoTrack) {
          const vs = await getLocalStream({ audio: false, video: true });
          videoTrack = vs.getVideoTracks()[0];
          if (videoTrack) {
            ls.addTrack(videoTrack);
            // adiciona/replace nos peers
            for (const p of peersRef.current.values()) {
              const sender = getSenderForKind(p.pc, 'video');
              if (sender) {
                await sender.replaceTrack(videoTrack);
              } else {
                p.pc.addTrack(videoTrack, new MediaStream([videoTrack]));
              }
            }
          }
        } else {
          videoTrack.enabled = true;
          for (const p of peersRef.current.values()) {
            const sender = getSenderForKind(p.pc, 'video');
            if (sender) await sender.replaceTrack(videoTrack);
          }
        }
        videoEnabledRef.current = true;
        setVideoEnabled(true);
        // se estava compartilhando tela, parar
        if (screenSharingRef.current) {
          await stopScreenShareInternal(false);
        }
        setLocalStream(new MediaStream(ls.getTracks()));
      } else {
        const videoTrack = ls.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.enabled = false;
          // Mantém o track mas desabilita; para economizar podemos parar.
          // Vamos parar para liberar a câmera.
          videoTrack.stop();
          ls.removeTrack(videoTrack);
          for (const p of peersRef.current.values()) {
            const sender = getSenderForKind(p.pc, 'video');
            if (sender) await sender.replaceTrack(null);
          }
        }
        videoEnabledRef.current = false;
        setVideoEnabled(false);
        setLocalStream(new MediaStream(ls.getTracks()));
      }
      emitMediaState();
    } catch (err) {
      console.error('toggleVideo error', err);
      setError('Não foi possível acessar a câmera.');
    }
  }, [emitMediaState]);

  const stopScreenShareInternal = useCallback(async (emit = true) => {
    const ss = screenStreamRef.current;
    if (ss) {
      ss.getTracks().forEach((t) => t.stop());
      screenStreamRef.current = null;
      setLocalScreenStream(null);
    }
    screenSharingRef.current = false;
    setScreenSharing(false);

    // volta para câmera se estiver ligada, senão remove video
    const ls = localStreamRef.current;
    const camTrack = ls?.getVideoTracks().find((t) => t.readyState === 'live') || null;
    for (const p of peersRef.current.values()) {
      const videoSender = getSenderForKind(p.pc, 'video');
      if (videoSender) {
        try { await videoSender.replaceTrack(camTrack); } catch {}
      }
    }
    if (emit) emitMediaState();
  }, [emitMediaState]);

  const startScreenShare = useCallback(async (sourceId = null) => {
    try {
      if (window.electronAPI?.setDisplaySource) {
        await window.electronAPI.setDisplaySource(sourceId);
      }
      const ds = await getDisplayStream();
      const track = ds.getVideoTracks()[0];
      if (!track) throw new Error('Nenhuma trilha de vídeo de tela.');

      // para compartilhamento anterior
      if (screenStreamRef.current) {
        stopStream(screenStreamRef.current);
      }

      screenStreamRef.current = ds;
      setLocalScreenStream(ds);
      screenSharingRef.current = true;
      setScreenSharing(true);

      // se câmera estava ligada, desliga para simplificar (um vídeo por vez)
      if (videoEnabledRef.current) {
        const ls = localStreamRef.current;
        const camTrack = ls?.getVideoTracks()[0];
        if (camTrack) {
          camTrack.stop();
          ls.removeTrack(camTrack);
        }
        videoEnabledRef.current = false;
        setVideoEnabled(false);
        if (ls) setLocalStream(new MediaStream(ls.getTracks()));
      }

      for (const p of peersRef.current.values()) {
        const sender = getSenderForKind(p.pc, 'video');
        if (sender) {
          await sender.replaceTrack(track);
        } else {
          p.pc.addTrack(track, ds);
        }
      }

      track.onended = () => {
        stopScreenShareInternal(true).catch(() => {});
      };

      emitMediaState();
    } catch (err) {
      console.error('startScreenShare error', err);
      setError('Não foi possível iniciar o compartilhamento de tela.');
      // limpa estado
      if (screenStreamRef.current) {
        stopStream(screenStreamRef.current);
        screenStreamRef.current = null;
      }
      setLocalScreenStream(null);
      screenSharingRef.current = false;
      setScreenSharing(false);
    }
  }, [emitMediaState, stopScreenShareInternal]);

  const stopScreenShare = useCallback(async () => {
    await stopScreenShareInternal(true);
  }, [stopScreenShareInternal]);

  const switchAudioInput = useCallback(async (deviceId) => {
    try {
      const newRawStream = await getLocalStream({ audio: true, video: false, audioDeviceId: deviceId });
      const rawTrack = newRawStream.getAudioTracks()[0];
      const ls = localStreamRef.current;
      if (!ls || !rawTrack) return;

      // remove track antigo do stream local
      const oldTrack = ls.getAudioTracks()[0];
      if (oldTrack) {
        oldTrack.stop();
        ls.removeTrack(oldTrack);
      }

      cleanupMicPipeline();
      const processed = createProcessedMicTrack(rawTrack);
      const newTrack = processed.track;
      newTrack.enabled = audioEnabledRef.current;
      ls.addTrack(newTrack);

      for (const p of peersRef.current.values()) {
        const sender = getSenderForKind(p.pc, 'audio');
        if (sender) await sender.replaceTrack(newTrack);
      }
      setLocalStream(new MediaStream(ls.getTracks()));

      // atualiza monitor de fala local
      if (localAnalyserCleanupRef.current) localAnalyserCleanupRef.current();
      localAnalyserCleanupRef.current = attachSpeakingMonitor(new MediaStream([newTrack]), (speaking) => {
        setLocalSpeaking(speaking);
      }, {
        getThreshold: () => 52 - (micSensitivityRef.current * 0.4),
        holdMs: 180,
        onLevel: (avg) => setLocalMicLevel(Math.min(100, Math.round((avg / 60) * 100))),
      });
    } catch (err) {
      console.error('switchAudioInput error', err);
      setError('Não foi possível trocar o microfone.');
    }
  }, [attachSpeakingMonitor, cleanupMicPipeline, createProcessedMicTrack]);

  // cleanup on unmount
  useEffect(() => {
    return () => {
      try { socketRef.current?.disconnect(); } catch {}
      clearWakeHint();
      closeAllPeers();
      releasePlaceholderVideoTrack();
      stopStream(localStreamRef.current);
      stopStream(screenStreamRef.current);
      cleanupMicPipeline();
      if (localAnalyserCleanupRef.current) localAnalyserCleanupRef.current();
      if (localAudioContextRef.current) {
        try { localAudioContextRef.current.close(); } catch {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    status,
    error,
    statusMessage,
    roomCode,
    selfId,
    peers,
    localStream,
    localScreenStream,
    audioEnabled,
    videoEnabled,
    deafened,
    screenSharing,
    localSpeaking,
    localMicLevel,
    micSensitivity,
    setMicSensitivity: setMicSensitivityValue,
    micVolume,
    setMicVolume: applyMicVolume,
    usingTurn,
    joinRoom,
    leaveRoom,
    toggleAudio,
    toggleVideo,
    toggleDeafened,
    startScreenShare,
    stopScreenShare,
    switchAudioInput,
    setError,
  };
}


