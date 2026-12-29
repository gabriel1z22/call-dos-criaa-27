import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import JoinScreen from './components/JoinScreen';
import ControlsBar from './components/ControlsBar';
import DeviceSettings from './components/DeviceSettings';
import VideoTile from './components/VideoTile';
import ScreenSharePicker from './components/ScreenSharePicker';
import { useVoiceRoom } from './hooks/useVoiceRoom';
import { loadPrefs, savePrefs, DEFAULT_SERVER_URL } from './lib/storage';
import { enumerateMediaDevicesSafe } from './lib/media';

export default function App() {
  const prefs = useMemo(() => loadPrefs(), []);
  const [nickname, setNickname] = useState(prefs.nickname || '');
  const [serverUrl, setServerUrl] = useState(prefs.serverUrl || DEFAULT_SERVER_URL);
  const [roomInput, setRoomInput] = useState(prefs.roomCode || '');
  const [audioInputId, setAudioInputId] = useState(prefs.audioInputId || '');
  const [audioOutputId, setAudioOutputId] = useState(prefs.audioOutputId || '');
  const [speakerVolume, setSpeakerVolume] = useState(
    Number.isFinite(prefs.speakerVolume) ? prefs.speakerVolume : 100
  );
  const [turnEnabled, setTurnEnabled] = useState(!!prefs.turnEnabled);
  const [turnUrls, setTurnUrls] = useState(prefs.turnUrls || '');
  const [turnUsername, setTurnUsername] = useState(prefs.turnUsername || '');
  const [turnCredential, setTurnCredential] = useState(prefs.turnCredential || '');
  const [devices, setDevices] = useState([]);
  const [showSettings, setShowSettings] = useState(false);
  const [showSharePicker, setShowSharePicker] = useState(false);
  const [shareSources, setShareSources] = useState([]);
  const [loadingSources, setLoadingSources] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expandedShareId, setExpandedShareId] = useState(null);
  const expandedOverlayRef = useRef(null);
  const expandedVideoRef = useRef(null);

  const {
    status,
    error,
    statusMessage,
    roomCode,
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
    setMicSensitivity,
    micVolume,
    setMicVolume,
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
  } = useVoiceRoom();

  const inRoom = status === 'connected' || status === 'connecting';

  useEffect(() => {
    // carrega devices (labels podem aparecer vazias até permissão)
    refreshDevices();
    // aplica configurações salvas localmente
    if (typeof prefs.micSensitivity === 'number') {
      setMicSensitivity(prefs.micSensitivity);
    }
    if (typeof prefs.micVolume === 'number') {
      setMicVolume(prefs.micVolume);
    }
    if (typeof prefs.speakerVolume === 'number') {
      setSpeakerVolume(prefs.speakerVolume);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshDevices() {
    const list = await enumerateMediaDevicesSafe();
    setDevices(list);
  }

  // quando entra na sala, tenta atualizar labels de devices
  useEffect(() => {
    if (status === 'connected') {
      refreshDevices();
    }
  }, [status]);

  const audioInputs = devices.filter((d) => d.kind === 'audioinput');
  const audioOutputs = devices.filter((d) => d.kind === 'audiooutput');

  const handleJoin = async ({ nickname: n, roomCode: r, serverUrl: s, turnConfig }) => {
    setNickname(n);
    setRoomInput(r);
    setServerUrl(s);
    if (turnConfig) {
      setTurnEnabled(!!turnConfig.enabled);
      setTurnUrls(turnConfig.urls || '');
      setTurnUsername(turnConfig.username || '');
      setTurnCredential(turnConfig.credential || '');
    }
    savePrefs({
      nickname: n,
      roomCode: r,
      serverUrl: s,
      audioInputId,
      audioOutputId,
      turnEnabled: !!turnConfig?.enabled,
      turnUrls: turnConfig?.urls || '',
      turnUsername: turnConfig?.username || '',
      turnCredential: turnConfig?.credential || '',
    });
    await joinRoom({
      roomCode: r,
      nickname: n,
      serverUrl: s,
      audioDeviceId: audioInputId || undefined,
      turnConfig,
    });
  };

  const handleLeave = () => {
    leaveRoom();
    setError('');
  };

  const handleChangeAudioInput = async (id) => {
    setAudioInputId(id);
    savePrefs({ audioInputId: id });
    if (status === 'connected') {
      await switchAudioInput(id || undefined);
      refreshDevices();
    }
  };

  const handleChangeAudioOutput = (id) => {
    setAudioOutputId(id);
    savePrefs({ audioOutputId: id });
  };

  const handleChangeMicSensitivity = (value) => {
    const n = Number(value);
    setMicSensitivity(n);
    savePrefs({ micSensitivity: n });
  };

  const handleChangeMicVolume = (value) => {
    const n = Number(value);
    setMicVolume(n);
    savePrefs({ micVolume: n });
  };

  const handleChangeSpeakerVolume = (value) => {
    const n = Number(value);
    setSpeakerVolume(n);
    savePrefs({ speakerVolume: n });
  };

  const onToggleScreen = async () => {
    if (screenSharing) {
      await stopScreenShare();
      return;
    }
    // No Electron, mostramos seletor de fontes. No browser, vamos direto.
    if (window.electronAPI?.getDesktopSources) {
      setShowSharePicker(true);
      setLoadingSources(true);
      try {
        const sources = await window.electronAPI.getDesktopSources();
        setShareSources(sources || []);
      } catch (e) {
        console.error(e);
        setError('Não foi possível listar as fontes de tela.');
        setShowSharePicker(false);
      } finally {
        setLoadingSources(false);
      }
    } else {
      await startScreenShare(null);
    }
  };

  const handlePickSource = async (source) => {
    setShowSharePicker(false);
    await startScreenShare(source?.id || null);
  };

  const copyRoom = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = roomCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }
  };

  const retryConnection = async () => {
    setError('');
    await joinRoom({
      roomCode: roomInput || roomCode,
      nickname: nickname || 'Convidado',
      serverUrl,
      audioDeviceId: audioInputId || undefined,
      turnConfig: {
        enabled: !!turnEnabled,
        urls: turnUrls,
        username: turnUsername,
        credential: turnCredential,
      },
    });
  };

  // Em sala (calculado antes do early return para manter a ordem dos hooks)
  const localVideoEnabled = videoEnabled || screenSharing;
  const localName = nickname || 'Você';

  const sharedTiles = [
    ...(screenSharing && localScreenStream
      ? [{ id: 'local', name: localName, stream: localScreenStream, isLocal: true, muted: true }]
      : []),
    ...peers
      .filter((p) => p.screenSharing && p.stream)
      .map((p) => ({ id: p.id, name: p.nickname, stream: p.stream, isLocal: false, muted: deafened })),
  ];
  const expandedShare = sharedTiles.find((t) => t.id === expandedShareId) || null;

  useEffect(() => {
    if (expandedShareId && !expandedShare) setExpandedShareId(null);
  }, [expandedShareId, expandedShare]);

  useEffect(() => {
    if (!expandedShare) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setExpandedShareId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expandedShare]);

  const setExpandedVideoRef = useCallback((el) => {
    expandedVideoRef.current = el;
    if (!el) return;
    if (expandedShare?.stream) {
      if (el.srcObject !== expandedShare.stream) el.srcObject = expandedShare.stream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [expandedShare?.stream]);

  useEffect(() => {
    const el = expandedVideoRef.current;
    if (!el) return;
    if (expandedShare?.stream) {
      if (el.srcObject !== expandedShare.stream) el.srcObject = expandedShare.stream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [expandedShare?.stream]);

  const toggleExpandedFullscreen = () => {
    const el = expandedOverlayRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  if (!inRoom) {
    return (
      <JoinScreen
        initialNickname={nickname}
        initialRoomCode={roomInput}
        initialServerUrl={serverUrl}
        initialTurnEnabled={turnEnabled}
        initialTurnUrls={turnUrls}
        initialTurnUsername={turnUsername}
        initialTurnCredential={turnCredential}
        onJoin={handleJoin}
        status={status}
        error={error}
        statusMessage={statusMessage}
      />
    );
  }

  return (
    <div className="h-full flex flex-col bg-bg-primary text-text-primary">
      {/* Top bar */}
      <header className="h-16 border-b border-white/5 bg-bg-secondary/95 flex items-center justify-between px-4 gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white">
              <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Z" fill="currentColor"/>
              <path d="M7 11a1 1 0 1 0-2 0 7 7 0 0 0 6 6.93V20H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-2.07A7 7 0 0 0 19 11a1 1 0 1 0-2 0 5 5 0 0 1-10 0Z" fill="currentColor"/>
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-semibold truncate">Call dos Cria</h1>
              <span className="text-text-muted text-sm">/</span>
              <span className="text-text-secondary text-sm truncate">{roomCode || '...'}</span>
              <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${status === 'connected' ? 'bg-green-500/15 text-green-300' : 'bg-yellow-500/15 text-yellow-200'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${status === 'connected' ? 'bg-green-400' : 'bg-yellow-300 animate-pulse'}`} />
                {status === 'connected' ? 'Conectado' : (statusMessage || 'Conectando')}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {sharedTiles.length === 1 && (
            <button
              onClick={() => setExpandedShareId(sharedTiles[0].id)}
              className="px-3 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-white text-sm transition inline-flex items-center gap-1.5"
              title="Expandir compartilhamento de tela"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Expandir tela
            </button>
          )}
          <button
            onClick={copyRoom}
            className="px-3 py-1.5 rounded-md bg-bg-tertiary hover:bg-bg-hover border border-white/5 text-sm text-text-secondary hover:text-text-primary transition"
            title="Copiar código da sala"
          >
            {copied ? 'Copiado!' : 'Copiar código'}
          </button>
          <button
            onClick={() => { setShowSettings((v) => !v); refreshDevices(); }}
            className={`px-3 py-1.5 rounded-md border border-white/5 text-sm transition ${showSettings ? 'bg-accent text-white' : 'bg-bg-tertiary hover:bg-bg-hover text-text-secondary hover:text-text-primary'}`}
            title="Configurações de áudio"
          >
            Áudio
          </button>
        </div>
      </header>

      {/* Settings panel */}
      {showSettings && (
        <div className="border-b border-white/5 bg-bg-secondary px-4 py-3">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-text-secondary">Dispositivos de áudio</p>
              <button onClick={refreshDevices} className="text-xs text-text-muted hover:text-text-primary">Atualizar</button>
            </div>
            <DeviceSettings
              audioInputs={audioInputs}
              audioOutputs={audioOutputs}
              selectedAudioInput={audioInputId}
              selectedAudioOutput={audioOutputId}
              onChangeAudioInput={handleChangeAudioInput}
              onChangeAudioOutput={handleChangeAudioOutput}
              micSensitivity={micSensitivity}
              onChangeMicSensitivity={handleChangeMicSensitivity}
              micVolume={micVolume}
              onChangeMicVolume={handleChangeMicVolume}
              micLevel={localMicLevel}
              speakerVolume={speakerVolume}
              onChangeSpeakerVolume={handleChangeSpeakerVolume}
            />
            <p className="text-xs text-text-muted mt-2">
              Dica: aumente a sensibilidade se seu microfone estiver baixo, ou diminua se estiver captando ruído de fundo.
            </p>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 min-h-0 overflow-auto p-4">
        <div className="max-w-7xl mx-auto h-full flex flex-col gap-4">
          {status !== 'connected' && statusMessage && (
            <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-yellow-200/40 border-t-yellow-200 animate-spin shrink-0" />
                <span>{statusMessage}</span>
              </div>
              <button
                onClick={retryConnection}
                className="px-2.5 py-1 rounded-md bg-yellow-400/10 hover:bg-yellow-400/20 border border-yellow-300/20 text-yellow-100 text-xs"
              >
                Reconectar
              </button>
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200 flex items-center justify-between gap-4">
              <span>{error}</span>
              <button onClick={() => setError('')} className="text-red-100/80 hover:text-white text-xs">Fechar</button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-0 flex-1">
            {/* Vídeos / tiles */}
            <section className="lg:col-span-3 min-h-0">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 auto-rows-fr">
                <VideoTile
                  name={localName}
                  stream={screenSharing ? localScreenStream : localStream}
                  muted={true}
                  isLocal={true}
                  audioEnabled={audioEnabled}
                  videoEnabled={localVideoEnabled}
                  screenSharing={screenSharing}
                  deafened={deafened}
                  speaking={localSpeaking}
                  audioOutputId={audioOutputId}
                  speakerVolume={speakerVolume}
                  large={peers.length === 0}
                  onExpand={screenSharing ? () => setExpandedShareId('local') : undefined}
                />
                {peers.map((p) => (
                  <VideoTile
                    key={p.id}
                    name={p.nickname}
                    stream={p.stream}
                    muted={deafened}
                    isLocal={false}
                    audioEnabled={p.audioEnabled}
                    videoEnabled={p.videoEnabled || p.screenSharing}
                    screenSharing={p.screenSharing}
                    deafened={p.deafened}
                    speaking={p.speaking}
                    audioOutputId={audioOutputId}
                    speakerVolume={speakerVolume}
                    onExpand={p.screenSharing ? () => setExpandedShareId(p.id) : undefined}
                  />
                ))}
              </div>
              {peers.length === 0 && (
                <div className="mt-6 text-center text-text-muted text-sm">
                  Você está sozinho na sala. Compartilhe o código <span className="text-text-secondary font-medium">{roomCode}</span> com os cria.
                </div>
              )}
            </section>

            {/* Sidebar: participantes */}
            <aside className="lg:col-span-1 bg-bg-secondary border border-white/5 rounded-xl p-3 min-h-[180px]">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wide">Participantes</h2>
                <span className="text-xs text-text-muted bg-bg-tertiary px-2 py-0.5 rounded-full">{peers.length + 1}</span>
              </div>
              <ul className="space-y-2">
                <li className="flex items-center gap-3 px-2 py-2 rounded-lg bg-bg-tertiary/60">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${localSpeaking ? 'bg-[#2f3a33] text-accent-green ring-2 ring-accent-green/50' : 'bg-[#3a3c42] text-text-primary'}`}>
                    {(localName || '?').slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm truncate">{localName} <span className="text-text-muted">(você)</span></p>
                    <p className="text-xs text-text-muted truncate">
                      {deafened ? 'ensurdecido' : (audioEnabled ? 'microfone ativo' : 'microfone mutado')}
                      {screenSharing ? ' • tela' : (videoEnabled ? ' • câmera' : '')}
                    </p>
                  </div>
                  <div className="text-xs">
                    {!audioEnabled && <span className="text-red-300">mic off</span>}
                  </div>
                </li>
                {peers.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-bg-tertiary/40">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${p.speaking ? 'bg-[#2f3a33] text-accent-green ring-2 ring-accent-green/50' : 'bg-[#3a3c42] text-text-primary'}`}>
                      {(p.nickname || '?').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm truncate">{p.nickname}</p>
                      <p className="text-xs text-text-muted truncate">
                        {p.deafened ? 'ensurdecido' : (p.audioEnabled ? 'no áudio' : 'mutado')}
                        {p.screenSharing ? ' • tela' : (p.videoEnabled ? ' • câmera' : '')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-text-muted">
                      {!p.audioEnabled && <span className="text-red-300 text-[10px]">MUTE</span>}
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 pt-3 border-t border-white/5">
                <p className="text-[11px] text-text-muted leading-relaxed">
                  Conexão P2P (mesh). Melhor para grupos pequenos (até ~6-8 pessoas).
                  {turnEnabled ? ' TURN configurado (melhor chance em redes difíceis).' : ' Para internet restrita, configure TURN no menu avançado da entrada.'}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Controls */}
      <footer className="border-t border-white/5 bg-bg-secondary/95">
        <div className="max-w-5xl mx-auto">
          <div className="px-4 pt-2 flex items-center justify-between text-xs text-text-muted gap-3">
            <span>{screenSharing ? 'Compartilhando tela' : (videoEnabled ? 'Câmera ligada' : 'Só voz')}</span>
            <span className="truncate ml-4">Servidor: {serverUrl}{usingTurn ? ' • TURN ativo' : ''}</span>
          </div>
          <ControlsBar
            audioEnabled={audioEnabled}
            deafened={deafened}
            videoEnabled={videoEnabled}
            screenSharing={screenSharing}
            onToggleAudio={toggleAudio}
            onToggleDeafened={toggleDeafened}
            onToggleVideo={toggleVideo}
            onToggleScreen={onToggleScreen}
            onLeave={handleLeave}
          />
        </div>
      </footer>

      {showSharePicker && (
        <ScreenSharePicker
          sources={shareSources}
          loading={loadingSources}
          onSelect={handlePickSource}
          onClose={() => setShowSharePicker(false)}
        />
      )}

      {expandedShare && (
        <div ref={expandedOverlayRef} className="fixed inset-0 z-50 bg-black flex flex-col">
          <div className="h-12 px-4 flex items-center justify-between gap-3 bg-bg-secondary border-b border-white/5 shrink-0">
            <div className="flex items-center gap-2 text-sm font-medium min-w-0">
              <span className="w-2 h-2 rounded-full bg-accent-green shrink-0" />
              <span className="truncate">Compartilhamento de {expandedShare.name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={toggleExpandedFullscreen}
                className="px-3 py-1.5 rounded-md bg-bg-tertiary hover:bg-bg-hover border border-white/5 text-xs text-text-secondary hover:text-text-primary transition"
                title="Alternar tela cheia"
              >
                Tela cheia
              </button>
              <button
                onClick={() => setExpandedShareId(null)}
                className="px-3 py-1.5 rounded-md bg-accent hover:bg-accent-hover text-white text-xs transition"
                title="Fechar visualização expandida (Esc)"
              >
                Fechar (Esc)
              </button>
            </div>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <video
              ref={setExpandedVideoRef}
              autoPlay
              playsInline
              muted
              onDoubleClick={toggleExpandedFullscreen}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
