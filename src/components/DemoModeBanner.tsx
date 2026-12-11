import React from 'react';
import { Sparkles, ArrowRight, Eye } from 'lucide-react';

interface DemoModeBannerProps {
  onOpenAuth: () => void;
}

export const DemoModeBanner: React.FC<DemoModeBannerProps> = ({
  onOpenAuth,
}) => {
  return (
    <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-slate-900/90 to-emerald-500/10 px-4 py-3 shadow-lg shadow-black/25">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Eye className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                <Sparkles className="h-3 w-3" />
                Modo Demonstração
              </span>
              <span className="text-xs font-bold text-slate-100">
                Explore o painel completo sem cadastro
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">
              Você está navegando com dados fictícios da carteira de exemplo. Crie sua conta para cadastrar seus imóveis reais e publicar sua vitrine exclusiva.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAuth}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md shadow-amber-500/20 hover:brightness-105 transition cursor-pointer"
        >
          <span>Criar Conta Grátis</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
