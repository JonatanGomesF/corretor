import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Globe,
  MessageCircle,
  Plus,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import type { Lead, Profile, Property, Visit } from '../types/database';
import {
  buildWhatsAppUrl,
  formatCompactCurrency,
  formatCurrency,
  formatDateBR,
  getPublicShowcaseUrl,
  LEAD_STAGE_META,
  VISIT_STATUS_META,
} from '../utils/formatters';

interface DashboardViewProps {
  profile: Profile;
  properties: Property[];
  leads: Lead[];
  visits: Visit[];
  isDemo: boolean;
  onRequireAuth: (reason?: string) => boolean;
  onNavigateTab: (tab: 'imoveis' | 'leads' | 'visitas' | 'perfil') => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  properties,
  leads,
  visits,
  isDemo,
  onRequireAuth,
  onNavigateTab,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const showcaseUrl = getPublicShowcaseUrl(profile.slug);

  const metrics = useMemo(() => {
    const availableProperties = properties.filter(
      (p) => p.status === 'Disponível'
    );
    const newLeads = leads.filter((l) => l.stage === 'new');

    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const sevenDaysAhead = startOfToday + 7 * 86400_000;

    const weekVisits = visits.filter((v) => {
      if (v.status !== 'scheduled') return false;
      const t = Date.parse(`${v.visit_date}T00:00:00`);
      return Number.isFinite(t) && t >= startOfToday && t <= sevenDaysAhead;
    });

    // VGV: Valor Geral de Vendas da carteira ativa (Disponível + Reservado para Venda)
    const vgv = properties
      .filter(
        (p) =>
          p.purpose === 'Venda' &&
          (p.status === 'Disponível' || p.status === 'Reservado')
      )
      .reduce((acc, p) => acc + Number(p.price || 0), 0);

    const activeRentalsMonthly = properties
      .filter(
        (p) =>
          p.purpose === 'Aluguel' &&
          (p.status === 'Disponível' || p.status === 'Reservado')
      )
      .reduce((acc, p) => acc + Number(p.price || 0), 0);

    return {
      availableCount: availableProperties.length,
      publishedCount: properties.filter((p) => p.is_published).length,
      newLeadsCount: newLeads.length,
      totalLeadsCount: leads.length,
      weekVisitsCount: weekVisits.length,
      vgv,
      activeRentalsMonthly,
    };
  }, [properties, leads, visits]);

  const upcomingVisits = useMemo(() => {
    return visits
      .filter((v) => v.status === 'scheduled')
      .sort((a, b) =>
        `${a.visit_date} ${a.visit_time}`.localeCompare(
          `${b.visit_date} ${b.visit_time}`
        )
      )
      .slice(0, 4);
  }, [visits]);

  const recentLeads = useMemo(() => {
    return [...leads]
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      .slice(0, 4);
  }, [leads]);

  const propertyById = useMemo(() => {
    const map = new Map<string, Property>();
    properties.forEach((p) => map.set(p.id, p));
    return map;
  }, [properties]);

  const handleCopyShowcaseLink = async () => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para obter e copiar o link real da sua vitrine pública de imóveis.'
      )
    ) {
      return;
    }
    try {
      await navigator.clipboard.writeText(showcaseUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      window.prompt('Copie o link da sua vitrine:', showcaseUrl);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            Visão Executiva
          </p>
          <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-white">
            Olá, {profile.full_name.split(' ')[0]}
          </h1>
          <p className="text-xs text-slate-400">
            {profile.agency_name || 'Carteira Independente'}
            {profile.creci ? ` • ${profile.creci}` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('imoveis')}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Gerenciar Imóveis</span>
        </button>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-3xl app-surface p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Imóveis Disponíveis
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-black tabular-nums text-white">
            {metrics.availableCount}
          </p>
          <p className="text-[11px] text-slate-400">
            {metrics.publishedCount} publicado(s) na vitrine
          </p>
        </div>

        <div className="rounded-3xl app-surface p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Leads Novos
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <UserPlus className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-black tabular-nums text-white">
            {metrics.newLeadsCount}
          </p>
          <p className="text-[11px] text-slate-400">
            {metrics.totalLeadsCount} total no funil CRM
          </p>
        </div>

        <div className="rounded-3xl app-surface p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Visitas da Semana
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <CalendarClock className="h-4 w-4" />
            </div>
          </div>
          <p className="text-2xl font-black tabular-nums text-white">
            {metrics.weekVisitsCount}
          </p>
          <p className="text-[11px] text-slate-400">
            Agendadas para os próximos 7 dias
          </p>
        </div>

        <div className="rounded-3xl app-surface p-4 space-y-2 border-amber-500/25">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Carteira (VGV)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p
            className="text-2xl font-black tabular-nums text-amber-300 truncate"
            title={formatCurrency(metrics.vgv)}
          >
            {formatCompactCurrency(metrics.vgv)}
          </p>
          <p className="text-[11px] text-slate-400 truncate">
            {metrics.activeRentalsMonthly > 0
              ? `+ ${formatCurrency(metrics.activeRentalsMonthly)}/mês locação`
              : 'Valor total em venda ativa'}
          </p>
        </div>
      </section>

      {/* Public Showcase Quick Action Banner */}
      <section className="rounded-3xl app-surface p-5 border-emerald-500/25 bg-gradient-to-r from-slate-900 via-[#0f1c32] to-emerald-950/30">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Globe className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-extrabold text-white">
                  Sua Vitrine Pública de Imóveis
                </h2>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  {isDemo ? 'Prévia Demo' : 'Online 24h'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Envie seu catálogo exclusivo no WhatsApp, Instagram ou Google Meu Negócio. Clientes agendam visitas direto no seu CRM.
              </p>
              <p className="mt-1.5 truncate font-mono text-xs text-amber-300/90">
                {showcaseUrl}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyShowcaseLink}
              className="flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md shadow-emerald-500/20 hover:bg-emerald-400 transition cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Link Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copiar Link da Minha Vitrine</span>
                </>
              )}
            </button>

            <a
              href={`/imoveis/${profile.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-2xl app-pill px-4 py-2.5 text-xs font-bold text-slate-200 hover:text-amber-300 hover:border-amber-500/40 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Abrir Vitrine</span>
            </a>
          </div>
        </div>
      </section>

      {/* Recent Leads & Upcoming Visits */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent Leads */}
        <section className="rounded-3xl app-surface p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-white">
                Leads Recentes
              </h2>
              <p className="text-[11px] text-slate-400">
                Últimos interessados recebidos no funil
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('leads')}
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              <span>Ver funil</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentLeads.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Nenhum lead cadastrado ainda.
            </p>
          ) : (
            <div className="space-y-2.5">
              {recentLeads.map((lead) => {
                const prop = lead.property_id
                  ? propertyById.get(lead.property_id)
                  : undefined;
                const stageMeta = LEAD_STAGE_META[lead.stage];
                const waUrl = buildWhatsAppUrl(
                  lead.phone,
                  `Olá ${lead.name}! Aqui é ${profile.full_name}${
                    prop ? `, sobre o imóvel "${prop.title}"` : ''
                  }. Como posso te ajudar?`
                );

                return (
                  <div
                    key={lead.id}
                    className="flex items-center justify-between gap-3 rounded-2xl app-elevated p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-xs font-bold text-white">
                          {lead.name}
                        </p>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${stageMeta.badgeClass}`}
                        >
                          {stageMeta.label}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {prop ? prop.title : 'Interesse geral'}
                      </p>
                    </div>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Chamar no WhatsApp"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Upcoming Visits */}
        <section className="rounded-3xl app-surface p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-white">
                Próximas Visitas
              </h2>
              <p className="text-[11px] text-slate-400">
                Agenda confirmada com seus clientes
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('visitas')}
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              <span>Ver agenda</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {upcomingVisits.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              Nenhuma visita agendada no momento.
            </p>
          ) : (
            <div className="space-y-2.5">
              {upcomingVisits.map((visit) => {
                const prop = propertyById.get(visit.property_id);
                const statusMeta = VISIT_STATUS_META[visit.status];

                return (
                  <div
                    key={visit.id}
                    className="flex items-center justify-between gap-3 rounded-2xl app-elevated p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex flex-col items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 px-2.5 py-1.5 text-center shrink-0">
                        <span className="text-[10px] font-extrabold text-amber-300">
                          {formatDateBR(visit.visit_date).slice(0, 5)}
                        </span>
                        <span className="text-xs font-black tabular-nums text-white">
                          {visit.visit_time}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {visit.client_name}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {prop ? prop.title : 'Imóvel vinculado'}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
