import { useCallback, useEffect, useRef } from 'react';

function initials(name) {
  return (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || '?';
}

export default function VideoTile({
  name,
  stream,
  muted = false,
  isLocal = false,
  audioEnabled = true,
  videoEnabled = false,
  screenSharing = false,
  deafened = false,
  speaking = false,
  audioOutputId = '',
  speakerVolume = 100,
  large = false,
  onExpand,
}) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const hasVideo = !!stream && stream.getVideoTracks().some((t) => t.enabled && t.readyState === 'live') && (videoEnabled || screenSharing);

  // Callback ref: garante que o srcObject seja anexado no exato momento em que
  // o <video> monta (quando hasVideo passa a true), mesmo que o stream já
  // exista antes. O vídeo fica sempre mudo; o áudio remoto toca no <audio>
  // separado, que controla setSinkId e o volume do alto-falante.
  const setVideoRef = useCallback((el) => {
    videoRef.current = el;
    if (!el) return;
    el.muted = true;
    if (stream) {
      if (el.srcObject !== stream) el.srcObject = stream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [stream]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    if (stream) {
      if (el.srcObject !== stream) el.srcObject = stream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [stream, hasVideo]);

  // Para áudio remoto em um elemento separado (para poder usar setSinkId)
  useEffect(() => {
    const el = audioRef.current;
    if (!el || isLocal) return;
    if (stream) {
      el.srcObject = stream;
      // aplica mute local via "deafened" global no App; aqui mantemos controle pelo prop muted
      el.muted = muted;
      el.volume = Math.max(0, Math.min(1, Number(speakerVolume) / 100));
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [stream, muted, isLocal]);

  // Volume do alto-falante (saída) para áudio remoto
  useEffect(() => {
    const el = audioRef.current;
    if (!el || isLocal) return;
    el.volume = Math.max(0, Math.min(1, Number(speakerVolume) / 100));
  }, [speakerVolume, isLocal]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || isLocal) return;
    if (typeof el.setSinkId === 'function' && audioOutputId) {
      el.setSinkId(audioOutputId).catch(() => {
        // Alguns navegadores/estados não permitem; ignorar.
      });
    }
  }, [audioOutputId, isLocal, stream]);

  return (
    <div
      className={[
        'video-tile group relative overflow-hidden rounded-2xl border min-h-[190px] flex items-center justify-center transition-all duration-300',
        speaking ? 'border-accent/70 shadow-[0_0_0_1px_rgba(45,212,111,0.6),0_0_40px_rgba(45,212,111,0.12)]' : 'border-white/[0.07] hover:border-white/[0.14]',
        large ? 'min-h-[340px]' : '',
      ].join(' ')}
    >
      {hasVideo ? (
        <video
          ref={setVideoRef}
          autoPlay
          playsInline
          muted // áudio remoto toca apenas no <audio> separado
          className={`w-full h-full object-contain bg-black ${isLocal && !screenSharing ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 p-6">
          <div className={`w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold ${speaking ? 'bg-[#2f3a33] text-accent-green ring-2 ring-accent-green/70' : 'bg-[#3a3c42] text-text-primary'}`}>
            {initials(name)}
          </div>
          <div className="text-sm text-text-secondary">{name}{isLocal ? ' (você)' : ''}</div>
        </div>
      )}

      {/* áudio remoto */}
      {!isLocal && <audio ref={audioRef} autoPlay playsInline />}

      {/* Botão de expandir quando há compartilhamento de tela */}
      {screenSharing && onExpand && (
        <button
          onClick={onExpand}
          title="Expandir compartilhamento"
          aria-label="Expandir compartilhamento"
          className="absolute right-3 top-3 p-2 rounded-xl bg-black/45 hover:bg-black/70 border border-white/10 text-white/90 hover:text-white transition backdrop-blur-md"
        >
          <ExpandIcon />
        </button>
      )}

      {/* Nome/estado */}
      <div className="absolute left-3 bottom-3 flex items-center gap-2 max-w-[calc(100%-1.5rem)]">
        <div className="px-2.5 py-1.5 rounded-lg bg-black/45 backdrop-blur-md border border-white/[0.08] text-xs text-white flex items-center gap-1.5 max-w-full shadow-lg">
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${audioEnabled ? (speaking ? 'bg-accent' : 'bg-white/30') : 'bg-red-400'}`} />
          <span className="truncate">{name}{isLocal ? ' (você)' : ''}</span>
          {!audioEnabled && (
            <span title="Microfone mutado" className="text-red-300 inline-flex">
              <MicOffIcon />
            </span>
          )}
          {deafened && !isLocal && (
            <span title="Áudio desativado" className="text-red-300 inline-flex">
              <HeadphoneOffIcon />
            </span>
          )}
          {screenSharing && (
            <span title="Compartilhando tela" className="text-green-300 inline-flex">
              <ScreenIcon />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function MicOffIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
      <path d="M9 9v2a3 3 0 0 0 4.12 2.78M15 9.34V6a3 3 0 0 0-5.36-1.86" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M19 11a7 7 0 0 1-9.87 6.4M5 11a7 7 0 0 0 3.13 5.83M12 18v3M8 21h8M3 3l18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
function HeadphoneOffIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
      <path d="M4 13v5a2 2 0 0 0 2 2h1v-7H6a2 2 0 0 0-2 2Zm16 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2v-3ZM4 13a8 8 0 0 1 13.66-5.66M20 13v-1c0-.7-.09-1.39-.26-2.04M3 3l18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
function ScreenIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
      <path d="M4 5h16v10H4V5Zm4 14h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
function ExpandIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

