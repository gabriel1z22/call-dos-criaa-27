export default function ScreenSharePicker({ sources, onSelect, onClose, loading }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl bg-bg-secondary border border-white/10 shadow-panel flex flex-col">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-text-primary">Compartilhar tela</h2>
            <p className="text-sm text-text-muted">Escolha uma tela ou janela para compartilhar.</p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-2 rounded-lg bg-bg-hover hover:bg-[#44474f] text-sm text-text-primary"
          >
            Cancelar
          </button>
        </div>

        <div className="p-5 overflow-auto">
          {loading ? (
            <div className="text-text-secondary py-10 text-center">Carregando fontes...</div>
          ) : sources.length === 0 ? (
            <div className="text-text-secondary py-10 text-center">Nenhuma fonte encontrada.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sources.map((source) => (
                <button
                  key={source.id}
                  onClick={() => onSelect(source)}
                  className="text-left rounded-xl border border-white/10 bg-bg-tertiary hover:bg-bg-hover hover:border-accent/60 transition overflow-hidden group"
                >
                  <div className="aspect-video bg-black/40 flex items-center justify-center overflow-hidden">
                    {source.thumbnail ? (
                      <img src={source.thumbnail} alt={source.name} className="w-full h-full object-contain" />
                    ) : (
                      <div className="text-text-muted text-sm">Sem prévia</div>
                    )}
                  </div>
                  <div className="p-3 flex items-center gap-2">
                    {source.appIcon && <img src={source.appIcon} alt="" className="w-4 h-4" />}
                    <span className="text-sm text-text-primary truncate group-hover:text-white">{source.name}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
