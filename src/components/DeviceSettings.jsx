export default function DeviceSettings({
  audioInputs,
  audioOutputs,
  selectedAudioInput,
  selectedAudioOutput,
  onChangeAudioInput,
  onChangeAudioOutput,
  micSensitivity = 65,
  onChangeMicSensitivity,
  micVolume = 100,
  onChangeMicVolume,
  micLevel = 0,
  speakerVolume = 100,
  onChangeSpeakerVolume,
  compact = false,
}) {
  return (
    <div className={compact ? "space-y-3" : "space-y-3"}>
      <div className={compact ? "flex gap-2" : "grid grid-cols-1 md:grid-cols-2 gap-3"}>
        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1.5">
            Microfone
          </span>
          <select
            value={selectedAudioInput}
            onChange={(e) => onChangeAudioInput(e.target.value)}
            className="w-full rounded-md bg-bg-input border border-white/10 px-2.5 py-2 text-sm text-text-primary outline-none focus:border-accent"
          >
            <option value="">Padrão do sistema</option>
            {audioInputs.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1.5">
            Saída de áudio
          </span>
          <select
            value={selectedAudioOutput}
            onChange={(e) => onChangeAudioOutput(e.target.value)}
            className="w-full rounded-md bg-bg-input border border-white/10 px-2.5 py-2 text-sm text-text-primary outline-none focus:border-accent"
          >
            <option value="">Padrão do sistema</option>
            {audioOutputs.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="rounded-lg border border-white/5 bg-bg-tertiary/40 p-3">
        <div className="flex items-center justify-between gap-3 mb-2">
          <label htmlFor="speaker-volume" className="text-[11px] font-semibold uppercase tracking-wide text-text-muted flex items-center gap-1.5">
            <SpeakerIcon />
            Volume do alto-falante
          </label>
          <span className="text-xs text-text-secondary tabular-nums">{speakerVolume}%</span>
        </div>
        <input
          id="speaker-volume"
          type="range"
          min="0"
          max="100"
          value={speakerVolume}
          onChange={(e) => onChangeSpeakerVolume?.(Number(e.target.value))}
          className="w-full accent-[#2dd46f]"
        />
        <div className="mt-1 flex justify-between text-[11px] text-text-muted">
          <span>Mudo</span>
          <span>100%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/5 bg-bg-tertiary/40 p-3">
          <div className="flex items-center justify-between gap-3 mb-2">
            <label htmlFor="mic-volume" className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
              Volume do microfone
            </label>
            <span className="text-xs text-text-secondary tabular-nums">{micVolume}%</span>
          </div>
          <input
            id="mic-volume"
            type="range"
            min="0"
            max="100"
            value={micVolume}
            onChange={(e) => onChangeMicVolume?.(Number(e.target.value))}
            className="w-full accent-[#2dd46f]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-text-muted">
            <span>0%</span>
            <span>100%</span>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] text-text-muted">Nível do microfone</span>
              <span className="text-[11px] text-text-muted tabular-nums">{micLevel}%</span>
            </div>
            <div className="h-2 rounded-full bg-black/30 overflow-hidden border border-white/5">
              <div
                className="h-full bg-accent transition-[width] duration-75"
                style={{ width: `${Math.max(0, Math.min(100, micLevel))}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-white/5 bg-bg-tertiary/40 p-3">
          <div className="flex items-center justify-between gap-3 mb-2">
            <label htmlFor="mic-sensitivity" className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
              Sensibilidade do microfone
            </label>
            <span className="text-xs text-text-secondary tabular-nums">{micSensitivity}%</span>
          </div>
          <input
            id="mic-sensitivity"
            type="range"
            min="0"
            max="100"
            value={micSensitivity}
            onChange={(e) => onChangeMicSensitivity?.(Number(e.target.value))}
            className="w-full accent-[#2dd46f]"
          />
          <div className="mt-1 flex justify-between text-[11px] text-text-muted">
            <span>Menos sensível</span>
            <span>Mais sensível</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SpeakerIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
      <path d="M4 9v6h3l5 4V5L7 9H4Z" fill="currentColor"/>
      <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
    </svg>
  );
}

