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
    <div className="min-h-full flex items-center justify-center p-6">
      <div className="absolute inset-0 pointer-events-none opacity-70">
        <div className="absolute -top-24 -left-10 w-72 h-72 rounded-full bg-accent/15" />
        <div className="absolute top-10 right-0 w-80 h-80 rounded-full bg-indigo-500/10" />
      </div>
      <div className="w-full max-w-lg glass-panel border border-white/10 rounded-2xl shadow-panel p-8 relative">
        <button
          type="button"
          onClick={() => setShowServerSettings((v) => !v)}
          className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-bg-hover transition"
          title="Configurações do servidor"
          aria-label="Configurações do servidor"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" stroke="currentColor" strokeWidth="2"/>
            <path d="M19.4 15a1 1 0 0 0 .2 1.1l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.1-.2 1 1 0 0 0-.6.9V20a2 2 0 0 1-4 0v-.1a1 1 0 0 0-.7-.9 1 1 0 0 0-1.1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0 .2-1.1 1 1 0 0 0-.9-.6H4a2 2 0 0 1 0-4h.1a1 1 0 0 0 .9-.7 1 1 0 0 0-.2-1.1l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.1.2h.1a1 1 0 0 0 .6-.9V4a2 2 0 0 1 4 0v.1a1 1 0 0 0 .6.9 1 1 0 0 0 1.1-.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0-.2 1.1v.1a1 1 0 0 0 .9.6H20a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.9.6Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <div className="mb-8 pr-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-11 h-11 rounded-2xl bg-accent flex items-center justify-center shadow-lg shadow-accent/25 ring-1 ring-white/10">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="text-white">
                <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Z" fill="currentColor"/>
                <path d="M7 11a1 1 0 1 0-2 0 7 7 0 0 0 6 6.93V20H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-2.07A7 7 0 0 0 19 11a1 1 0 1 0-2 0 5 5 0 0 1-10 0Z" fill="currentColor"/>
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-text-primary tracking-tight">Call dos Cria</h1>
              <p className="text-sm text-text-muted">Chamadas de voz, vídeo e tela para grupos pequenos.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <span className="text-[11px] px-2 py-1 rounded-full bg-white/5 border border-white/10 text-text-secondary">Sem login</span>
            <span className="text-[11px] px-2 py-1 rounded-full bg-white/5 border border-white/10 text-text-secondary">Sala por código</span>
            <span className="text-[11px] px-2 py-1 rounded-full bg-accent/15 border border-accent/20 text-green-200">Baixa latência</span>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-2">
              Seu apelido
            </label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Ex: Gabriel"
              maxLength={32}
              className="w-full rounded-lg bg-bg-input border border-white/10 px-3 py-2.5 text-text-primary placeholder:text-text-muted outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-text-secondary mb-2">
              Código da sala
            </label>
            <div className="flex gap-2">
              <input
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                placeholder="ex: sala-dos-amigos"
                className="flex-1 rounded-lg bg-bg-input border border-white/10 px-3 py-2.5 text-text-primary placeholder:text-text-muted outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
              />
              <button
                type="button"
                onClick={() => setRoomCode(createRoomCode())}
                className="px-3 py-2.5 rounded-lg bg-bg-hover hover:bg-[#44474f] text-text-primary text-sm font-medium border border-white/5 transition whitespace-nowrap"
                title="Criar um código de sala novo"
              >
                Criar sala
              </button>
            </div>
            <p className="text-xs text-text-muted mt-2">
              Compartilhe o mesmo código com seus amigos para entrarem na sala.
            </p>
          </div>

          {showServerSettings && (
            <div className="rounded-lg border border-white/10 bg-bg-tertiary/60 p-3 space-y-3">
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  Servidor de sinalização (avançado)
                </label>
                <input
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  placeholder={DEFAULT_SERVER_URL}
                  className="w-full rounded-lg bg-bg-input border border-white/10 px-3 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
                />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] text-text-muted">Padrão: {DEFAULT_SERVER_URL}</p>
                  <button
                    type="button"
                    onClick={() => setServerUrl(DEFAULT_SERVER_URL)}
                    className="text-[11px] text-text-secondary hover:text-text-primary underline"
                  >
                    Restaurar padrão
                  </button>
                </div>
              </div>

              <div className="border-t border-white/5 pt-3 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">TURN (opcional, recomendado)</p>
                    <p className="text-[11px] text-text-muted mt-1">Melhora conexões em redes restritas (4G/empresa).</p>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-text-secondary">
                    <input type="checkbox" checked={turnEnabled} onChange={(e) => setTurnEnabled(e.target.checked)} />
                    Ativar
                  </label>
                </div>
                <input
                  value={turnUrls}
                  onChange={(e) => setTurnUrls(e.target.value)}
                  placeholder="turn:seu-turn.com:3478, turns:seu-turn.com:443"
                  className="w-full rounded-lg bg-bg-input border border-white/10 px-3 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
                  disabled={!turnEnabled}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    value={turnUsername}
                    onChange={(e) => setTurnUsername(e.target.value)}
                    placeholder="Usuário TURN"
                    className="w-full rounded-lg bg-bg-input border border-white/10 px-3 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
                    disabled={!turnEnabled}
                  />
                  <input
                    value={turnCredential}
                    onChange={(e) => setTurnCredential(e.target.value)}
                    placeholder="Senha/credencial TURN"
                    type="password"
                    className="w-full rounded-lg bg-bg-input border border-white/10 px-3 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent focus:ring-2 focus:ring-accent/30 transition"
                    disabled={!turnEnabled}
                  />
                </div>
              </div>
            </div>
          )}

          {status === 'connecting' && (
            <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-100 flex items-start gap-2">
              <span className="w-4 h-4 mt-0.5 rounded-full border-2 border-yellow-200/40 border-t-yellow-200 animate-spin shrink-0" />
              <span>{statusMessage || 'Conectando ao servidor...'}</span>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!canJoin}
              className="flex-1 mt-2 rounded-lg bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-2.5 transition shadow-lg shadow-accent/20"
            >
              {status === 'connecting' ? 'Conectando...' : 'Entrar na sala'}
            </button>
            {showReconnect && (
              <button
                type="button"
                onClick={submit}
                className="mt-2 rounded-lg bg-bg-hover hover:bg-[#44474f] border border-white/10 text-text-primary font-medium px-4 py-2.5 transition"
              >
                Reconectar
              </button>
            )}
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-white/5 text-xs text-text-muted flex items-center justify-between gap-4">
          <span>Sem login. Sem conta. Só entrar e conversar.</span>
          <span className="text-text-secondary">v0.1</span>
        </div>
      </div>
    </div>
  );
}
