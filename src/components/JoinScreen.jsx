import { useEffect, useState } from 'react';
import { createRoomCode } from '../hooks/useVoiceRoom';
import { DEFAULT_SERVER_URL } from '../lib/storage';

export default function JoinScreen({
  initialNickname,
  initialRoomCode,
  initialServerUrl,
  initialTurnEnabled = false,
  initialTurnUrls = '',
  initialTurnUsername = '',
  initialTurnCredential = '',
  onJoin,
  status,
  error,
  statusMessage,
}) {
  const [nickname, setNickname] = useState(initialNickname || '');
  const [roomCode, setRoomCode] = useState(initialRoomCode || '');
  const [serverUrl, setServerUrl] = useState(initialServerUrl || DEFAULT_SERVER_URL);
  const [turnEnabled, setTurnEnabled] = useState(!!initialTurnEnabled);
  const [turnUrls, setTurnUrls] = useState(initialTurnUrls || '');
  const [turnUsername, setTurnUsername] = useState(initialTurnUsername || '');
  const [turnCredential, setTurnCredential] = useState(initialTurnCredential || '');
  const [showServerSettings, setShowServerSettings] = useState(false);

  useEffect(() => {
    setNickname(initialNickname || '');
    setRoomCode(initialRoomCode || '');
    setServerUrl(initialServerUrl || DEFAULT_SERVER_URL);
    setTurnEnabled(!!initialTurnEnabled);
    setTurnUrls(initialTurnUrls || '');
    setTurnUsername(initialTurnUsername || '');
    setTurnCredential(initialTurnCredential || '');
  }, [initialNickname, initialRoomCode, initialServerUrl, initialTurnEnabled, initialTurnUrls, initialTurnUsername, initialTurnCredential]);

  const canJoin = nickname.trim() && roomCode.trim() && status !== 'connecting';

  const submit = (e) => {
    e?.preventDefault?.();
    if (!canJoin) return;
    onJoin({
      nickname: nickname.trim(),
      roomCode: roomCode.trim().toLowerCase(),
      serverUrl: (serverUrl || DEFAULT_SERVER_URL).trim(),
      turnConfig: {
        enabled: !!turnEnabled,
        urls: turnUrls.trim(),
        username: turnUsername.trim(),
        credential: turnCredential,
      },
    });
  };

  const showReconnect = status === 'error';

  return (
    <div className="min-h-full flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-28 -left-16 w-96 h-96 rounded-full bg-accent/15 blur-3xl animate-floaty" />
        <div className="absolute top-20 right-[-60px] w-[28rem] h-[28rem] rounded-full bg-cyan-400/10 blur-3xl" />
        <div className="absolute bottom-[-120px] left-1/3 w-80 h-80 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <div className="w-full max-w-[1120px] grid lg:grid-cols-[1.05fr_0.95fr] gap-8 items-center relative">
        {/* Brand / pitch */}
        <div className="hidden lg:block px-2 animate-fadeUp">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-xs text-text-secondary mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_0_4px_rgba(45,212,111,0.12)]" />
            Comunicação em tempo real, sem atrito
          </div>
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent to-emerald-600 flex items-center justify-center shadow-glow ring-1 ring-white/20">
              <VionMark className="w-7 h-7 text-[#062012]" />
            </div>
            <div>
              <p className="text-sm tracking-[0.28em] uppercase text-text-muted font-semibold">Vion</p>
              <h1 className="text-5xl font-extrabold tracking-tight text-text-primary leading-none">
                Vion<span className="text-accent">27</span>
              </h1>
            </div>
          </div>
          <p className="text-xl text-text-secondary leading-relaxed max-w-xl">
            Voz, vídeo e tela em um espaço leve, privado e pronto em segundos.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 max-w-xl">
            <Feature icon={<BoltIcon />} title="Instantâneo" desc="Entre com um código. Sem conta." />
            <Feature icon={<ShieldIcon />} title="Direto" desc="P2P WebRTC, baixa latência." />
            <Feature icon={<ScreenIcon />} title="Completo" desc="Voz, câmera e tela." />
          </div>
          <p className="mt-10 text-xs text-text-muted">v0.3.1 • desktop para Windows</p>
        </div>

        {/* Form */}
        <div className="w-full max-w-lg lg:ml-auto glass-panel border border-white/[0.09] rounded-3xl shadow-panel p-7 sm:p-8 relative animate-fadeUp">
          <button
            type="button"
            onClick={() => setShowServerSettings((v) => !v)}
            className={`absolute top-4 right-4 w-10 h-10 rounded-xl flex items-center justify-center transition ${showServerSettings ? 'bg-accent/15 text-accent border border-accent/20' : 'text-text-muted hover:text-text-primary hover:bg-white/[0.06] border border-transparent'}`}
            title="Configurações do servidor"
            aria-label="Configurações do servidor"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" stroke="currentColor" strokeWidth="2"/>
              <path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 0 1-4 0v-.1a1 1 0 0 0-.7-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 0 1 0-4h.1a1 1 0 0 0 .9-.7 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2h.1a1 1 0 0 0 .6-.9V4a2 2 0 0 1 4 0v.1a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1v.1a1 1 0 0 0 .9.6H20a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.9.6Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>

          <div className="mb-7 pr-10">
            <div className="flex items-center gap-3 mb-2 lg:hidden">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-accent to-emerald-600 flex items-center justify-center shadow-glow ring-1 ring-white/20">
                <VionMark className="w-5 h-5 text-[#062012]" />
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-text-primary">Vion<span className="text-accent">27</span></h1>
            </div>
            <p className="text-sm text-text-muted mt-1">Entre em uma sala ou crie uma nova em segundos.</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-text-secondary mb-2">
                Seu apelido
              </label>
              <input
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Como você quer ser chamado?"
                maxLength={32}
                className="field-input"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-text-secondary mb-2">
                Código da sala
              </label>
              <div className="flex gap-2">
                <input
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  placeholder="ex: equipe-design"
                  className="field-input flex-1"
                />
                <button
                  type="button"
                  onClick={() => setRoomCode(createRoomCode())}
                  className="btn-ghost px-4 py-3 text-sm whitespace-nowrap"
                  title="Gerar um código novo"
                >
                  Gerar código
                </button>
              </div>
              <p className="text-xs text-text-muted mt-2">
                Quem tiver o código entra na mesma sala.
              </p>
            </div>

            {showServerSettings && (
              <div className="rounded-2xl border border-white/[0.08] bg-black/20 p-4 space-y-4">
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">
                    Servidor de sinalização (avançado)
                  </label>
                  <input
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    placeholder={DEFAULT_SERVER_URL}
                    className="field-input py-2.5 text-sm"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] text-text-muted truncate">Padrão: {DEFAULT_SERVER_URL}</p>
                    <button
                      type="button"
                      onClick={() => setServerUrl(DEFAULT_SERVER_URL)}
                      className="text-[11px] text-accent hover:text-accent-hover underline shrink-0"
                    >
                      Restaurar
                    </button>
                  </div>
                </div>

                <div className="border-t border-white/[0.06] pt-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">TURN (opcional)</p>
                      <p className="text-[11px] text-text-muted mt-1">Melhora conexões em redes restritas.</p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                      <input type="checkbox" className="accent-[#2dd46f]" checked={turnEnabled} onChange={(e) => setTurnEnabled(e.target.checked)} />
                      Ativar
                    </label>
                  </div>
                  <input
                    value={turnUrls}
                    onChange={(e) => setTurnUrls(e.target.value)}
                    placeholder="turn:seu-turn.com:3478, turns:seu-turn.com:443"
                    className="field-input py-2.5 text-sm disabled:opacity-50"
                    disabled={!turnEnabled}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      value={turnUsername}
                      onChange={(e) => setTurnUsername(e.target.value)}
                      placeholder="Usuário TURN"
                      className="field-input py-2.5 text-sm disabled:opacity-50"
                      disabled={!turnEnabled}
                    />
                    <input
                      value={turnCredential}
                      onChange={(e) => setTurnCredential(e.target.value)}
                      placeholder="Senha / credencial"
                      type="password"
                      className="field-input py-2.5 text-sm disabled:opacity-50"
                      disabled={!turnEnabled}
                    />
                  </div>
                </div>
              </div>
            )}

            {status === 'connecting' && (
              <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 px-3.5 py-3 text-sm text-amber-100 flex items-start gap-3">
                <span className="w-4 h-4 mt-0.5 rounded-full border-2 border-amber-200/30 border-t-amber-200 animate-spin shrink-0" />
                <span>{statusMessage || 'Conectando ao servidor...'}</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-400/25 bg-red-400/10 px-3.5 py-3 text-sm text-red-200">
                {error}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={!canJoin}
                className="btn-primary flex-1 py-3.5 text-[15px] disabled:opacity-45 disabled:cursor-not-allowed disabled:transform-none"
              >
                {status === 'connecting' ? 'Conectando...' : 'Entrar na sala'}
                {status !== 'connecting' && <ArrowIcon />}
              </button>
              {showReconnect && (
                <button
                  type="button"
                  onClick={submit}
                  className="btn-ghost px-4 py-3.5"
                >
                  Reconectar
                </button>
              )}
            </div>
          </form>

          <div className="mt-7 pt-4 border-t border-white/[0.06] text-[11px] text-text-muted flex items-center justify-between gap-4">
            <span>Sem login • P2P criptografado pelo navegador • Código de sala</span>
            <span className="text-text-muted/80 shrink-0">v0.3.1</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon, title, desc }) {
  return (
    <div className="rounded-2xl bg-white/[0.03] border border-white/[0.06] p-4">
      <div className="w-9 h-9 rounded-xl bg-accent/10 text-accent flex items-center justify-center mb-3">{icon}</div>
      <p className="text-sm font-semibold text-text-primary">{title}</p>
      <p className="text-xs text-text-muted mt-1 leading-relaxed">{desc}</p>
    </div>
  );
}

function VionMark({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 5.5 10.2 18.5h1.2L7.1 9.2 8.8 5.5H4Z" fill="currentColor" fillOpacity="0.9"/>
      <path d="M13.8 5.5 10.5 12.7l1 2.2L16.8 5.5h-3Z" fill="currentColor"/>
      <path d="M17.2 5.5 14.1 12l1.1 2.5L20 5.5h-2.8Z" fill="currentColor" fillOpacity="0.75"/>
    </svg>
  );
}
function BoltIcon() {
  return (<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/></svg>);
}
function ShieldIcon() {
  return (<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M12 3 20 6v5c0 5.25-3.4 8.74-8 10-4.6-1.26-8-4.75-8-10V6l8-3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/><path d="m9 12 2 2 4-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>);
}
function ScreenIcon() {
  return (<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 5h16v10H4V5Zm4 14h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>);
}
function ArrowIcon() {
  return (<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>);
}

