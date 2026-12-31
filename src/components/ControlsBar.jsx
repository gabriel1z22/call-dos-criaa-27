function Btn({ active = false, danger = false, onClick, title, children, disabled = false, primary = false }) {
  const base = 'relative w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-200 border';
  const style = danger
    ? (active
      ? 'bg-red-500/90 text-white border-red-400/40 shadow-[0_8px_24px_rgba(240,90,95,0.28)]'
      : 'bg-red-500/10 text-red-200 border-red-400/20 hover:bg-red-500 hover:text-white')
    : primary
      ? (active
        ? 'bg-accent text-[#062012] border-accent/60 shadow-glow'
        : 'bg-white/[0.06] text-text-primary border-white/[0.08] hover:bg-white/[0.1]')
      : (active
        ? 'bg-white/[0.08] text-text-primary border-white/[0.1] hover:bg-white/[0.12]'
        : 'bg-white/[0.04] text-text-secondary border-white/[0.07] hover:bg-white/[0.09] hover:text-text-primary');
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${style} disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.97]`}
    >
      {children}
    </button>
  );
}

export default function ControlsBar({
  audioEnabled,
  deafened,
  videoEnabled,
  screenSharing,
  onToggleAudio,
  onToggleDeafened,
  onToggleVideo,
  onToggleScreen,
  onLeave,
}) {
  return (
    <div className="flex items-center justify-center gap-2 sm:gap-3 px-4 py-3.5">
      <Btn
        onClick={onToggleAudio}
        active={audioEnabled}
        danger={!audioEnabled}
        title={audioEnabled ? 'Mutar microfone' : 'Desmutar microfone'}
      >
        {audioEnabled ? <MicIcon /> : <MicOffIcon />}
      </Btn>

      <Btn
        onClick={onToggleDeafened}
        active={!deafened}
        danger={deafened}
        title={deafened ? 'Ativar áudio (ouvir)' : 'Desativar áudio (ensurdecer)'}
      >
        {deafened ? <HeadphoneOffIcon /> : <HeadphoneIcon />}
      </Btn>

      <Btn
        onClick={onToggleVideo}
        active={videoEnabled}
        primary={videoEnabled}
        title={videoEnabled ? 'Desligar câmera' : 'Ligar câmera'}
      >
        {videoEnabled ? <CamIcon /> : <CamOffIcon />}
      </Btn>

      <Btn
        onClick={onToggleScreen}
        active={screenSharing}
        primary={screenSharing}
        title={screenSharing ? 'Parar compartilhamento' : 'Compartilhar tela'}
      >
        <ScreenIcon />
      </Btn>

      <div className="w-px h-8 bg-white/10 mx-2" />

      <button
        type="button"
        onClick={onLeave}
        title="Sair da sala"
        aria-label="Sair da sala"
        className="h-12 px-5 rounded-2xl flex items-center gap-2 bg-red-500/90 hover:bg-red-500 text-white font-semibold border border-red-400/30 shadow-[0_10px_24px_rgba(240,90,95,0.25)] transition-all active:scale-[0.97]"
      >
        <LeaveIcon />
        <span className="hidden sm:inline text-sm">Sair</span>
      </button>
    </div>
  );
}

function MicIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Z" fill="currentColor"/>
      <path d="M7 11a1 1 0 1 0-2 0 7 7 0 0 0 6 6.93V20H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-2.07A7 7 0 0 0 19 11a1 1 0 1 0-2 0 5 5 0 0 1-10 0Z" fill="currentColor"/>
    </svg>
  );
}
function MicOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M9 9v2a3 3 0 0 0 4.12 2.78M15 9.34V6a3 3 0 0 0-5.36-1.86" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M19 11a7 7 0 0 1-9.87 6.4M5 11a7 7 0 0 0 3.13 5.83M12 18v3M8 21h8M3 3l18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
function HeadphoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M4 13a8 8 0 0 1 16 0" stroke="currentColor" strokeWidth="2"/>
      <path d="M4 13v4a2 2 0 0 0 2 2h1v-7H6a2 2 0 0 0-2 1Zm16 0v4a2 2 0 0 1-2 2h-1v-7h1a2 2 0 0 1 2 1Z" fill="currentColor"/>
    </svg>
  );
}
function HeadphoneOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M4 13v5a2 2 0 0 0 2 2h1v-7H6a2 2 0 0 0-2 2Zm16 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2v-3ZM4 13a8 8 0 0 1 13.66-5.66M20 13v-1c0-.7-.09-1.39-.26-2.04M3 3l18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
function CamIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M15 8l4-2v12l-4-2v-8Z" fill="currentColor"/>
      <rect x="3" y="6" width="12" height="12" rx="2.5" fill="currentColor"/>
    </svg>
  );
}
function CamOffIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M15 10.5 19 8v8l-2.5-1.25M3 7a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      <path d="M14 17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.5M3 3l18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
function ScreenIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M4 5h16v10H4V5Zm4 14h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
function LeaveIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <path d="M9 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
