import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  LayoutGrid,
  List,
  Loader2,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  Lead,
  LeadInput,
  LeadStage,
  Profile,
  Property,
} from '../types/database';
import {
  buildWhatsAppUrl,
  formatCurrency,
  formatDateBR,
  LEAD_STAGE_META,
  LEAD_STAGES_ORDER,
} from '../utils/formatters';

interface LeadsCrmViewProps {
  profile: Profile;
  leads: Lead[];
  properties: Property[];
  onRequireAuth: (reason?: string) => boolean;
  onCreateLead: (input: LeadInput) => Promise<void>;
  onUpdateLead: (id: string, patch: Partial<LeadInput>) => Promise<void>;
  onDeleteLead: (id: string) => Promise<void>;
}

const EMPTY_LEAD: LeadInput = {
  name: '',
  phone: '',
  property_id: null,
  stage: 'new',
  notes: '',
};

export const LeadsCrmView: React.FC<LeadsCrmViewProps> = ({
  profile,
  leads,
  properties,
  onRequireAuth,
  onCreateLead,
  onUpdateLead,
  onDeleteLead,
}) => {
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | LeadStage>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LeadInput>(EMPTY_LEAD);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const propertyById = useMemo(() => {
    const map = new Map<string, Property>();
    properties.forEach((p) => map.set(p.id, p));
    return map;
  }, [properties]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      if (stageFilter !== 'all' && lead.stage !== stageFilter) return false;
      if (!q) return true;
      const prop = lead.property_id
        ? propertyById.get(lead.property_id)
        : undefined;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.notes.toLowerCase().includes(q) ||
        (prop?.title.toLowerCase().includes(q) ?? false)
      );
    });
  }, [leads, search, stageFilter, propertyById]);

  const openNewLead = () => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para registrar e acompanhar clientes no seu funil CRM.'
      )
    ) {
      return;
    }
    setEditingId(null);
    setForm(EMPTY_LEAD);
    setError(null);
    setModalOpen(true);
  };

  const openEditLead = (lead: Lead) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para editar dados e anotações de leads.'
      )
    ) {
      return;
    }
    setEditingId(lead.id);
    setForm({
      name: lead.name,
      phone: lead.phone,
      property_id: lead.property_id,
      stage: lead.stage,
      notes: lead.notes,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleStageChange = async (leadId: string, nextStage: LeadStage) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para mover leads entre etapas do funil.'
      )
    ) {
      return;
    }
    await onUpdateLead(leadId, { stage: nextStage });
  };

  const handleDelete = async (lead: Lead) => {
    if (
      !onRequireAuth('Crie sua conta gratuita para remover leads do funil.')
    ) {
      return;
    }
    if (!window.confirm(`Excluir o lead "${lead.name}"?`)) return;
    await onDeleteLead(lead.id);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Informe o nome do cliente.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: LeadInput = {
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim(),
        notes: form.notes.trim(),
        property_id: form.property_id || null,
      };
      if (editingId) {
        await onUpdateLead(editingId, payload);
      } else {
        await onCreateLead(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar lead.');
    } finally {
      setSaving(false);
    }
  };

  const renderLeadCard = (lead: Lead) => {
    const prop = lead.property_id
      ? propertyById.get(lead.property_id)
      : undefined;
    const stageMeta = LEAD_STAGE_META[lead.stage];
    const waUrl = buildWhatsAppUrl(
      lead.phone,
      `Olá ${lead.name}! Aqui é ${profile.full_name}${
        profile.agency_name ? ` (${profile.agency_name})` : ''
      }.${
        prop
          ? ` Vi seu interesse no imóvel "${prop.title}". Posso te passar mais detalhes ou agendar uma visita?`
          : ' Como posso te ajudar na busca pelo seu imóvel?'
      }`
    );

    return (
      <div
        key={lead.id}
        className="rounded-2xl app-elevated p-3.5 space-y-2.5 border border-slate-800 hover:border-amber-500/30 transition"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{lead.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
              <Phone className="h-3 w-3 text-slate-500" />
              <span>{lead.phone || 'Sem telefone'}</span>
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${stageMeta.badgeClass}`}
          >
            {stageMeta.label}
          </span>
        </div>

        {prop && (
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-2.5 py-2">
            <p className="flex items-center gap-1 text-[11px] font-semibold text-amber-300 truncate">
              <Building2 className="h-3 w-3 shrink-0" />
              <span className="truncate">{prop.title}</span>
            </p>
            <p className="text-[10px] text-slate-400">
              {prop.neighborhood} • {formatCurrency(prop.price)}
            </p>
          </div>
        )}

        {lead.notes && (
          <p className="line-clamp-2 text-xs text-slate-300 leading-relaxed">
            {lead.notes}
          </p>
        )}

        <div className="flex items-center gap-2 pt-1">
          <select
            aria-label="Alterar etapa do lead"
            value={lead.stage}
            onChange={(e) =>
              handleStageChange(lead.id, e.target.value as LeadStage)
            }
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 focus:border-amber-500 focus:outline-none"
          >
            {LEAD_STAGES_ORDER.map((stage) => (
              <option key={stage} value={stage}>
                {LEAD_STAGE_META[stage].label}
              </option>
            ))}
          </select>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25 transition"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[10px] text-slate-500">
          <span>Entrada: {formatDateBR(lead.created_at)}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEditLead(lead)}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-amber-300 cursor-pointer"
            >
              <Edit3 className="h-3 w-3" />
              Editar
            </button>
            <button
              type="button"
              onClick={() => handleDelete(lead)}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            Leads & Funil CRM
          </h1>
          <p className="text-xs text-slate-400">
            Acompanhe cada interessado do primeiro contato até a assinatura
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl app-pill p-1">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Funil</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>Lista</span>
            </button>
          </div>

          <button
            type="button"
            onClick={openNewLead}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Novo Lead</span>
          </button>
        </div>
      </div>

      {/* Search & Stage Pills */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente por nome, telefone, imóvel ou observação..."
            className="w-full rounded-2xl border border-slate-700/70 bg-slate-900/80 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              stageFilter === 'all'
                ? 'bg-amber-500 text-slate-950'
                : 'app-pill text-slate-300 hover:text-white'
            }`}
          >
            Todos ({leads.length})
          </button>
          {LEAD_STAGES_ORDER.map((stage) => {
            const count = leads.filter((l) => l.stage === stage).length;
            return (
              <button
                key={stage}
                type="button"
                onClick={() => setStageFilter(stage)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  stageFilter === stage
                    ? 'bg-amber-500 text-slate-950'
                    : 'app-pill text-slate-300 hover:text-white'
                }`}
              >
                {LEAD_STAGE_META[stage].label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Kanban or List View */}
      {filteredLeads.length === 0 ? (
        <div className="rounded-3xl app-surface p-10 text-center space-y-2">
          <Users className="mx-auto h-9 w-9 text-slate-600" />
          <p className="text-sm font-bold text-slate-300">
            Nenhum lead encontrado.
          </p>
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {LEAD_STAGES_ORDER.filter(
            (st) => stageFilter === 'all' || stageFilter === st
          ).map((stage) => {
            const items = filteredLeads.filter((l) => l.stage === stage);
            const meta = LEAD_STAGE_META[stage];

            return (
              <div
                key={stage}
                className="w-[300px] shrink-0 rounded-3xl app-surface p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${meta.dotClass}`} />
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-white">
                      {meta.label}
                    </h2>
                  </div>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-300">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {items.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-slate-800 py-6 text-center text-[11px] text-slate-500">
                      Nenhum cliente nesta etapa
                    </p>
                  ) : (
                    items.map(renderLeadCard)
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filteredLeads.map(renderLeadCard)}
        </div>
      )}

      {/* Modal Create / Edit Lead */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 overflow-y-auto">
          <div className="relative my-auto w-full max-w-md rounded-3xl app-surface p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-extrabold text-white">
                {editingId ? 'Editar Lead' : 'Novo Lead no Funil'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl app-pill text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Nome do Cliente *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex.: Mariana Costa"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  WhatsApp / Telefone
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Imóvel de Interesse
                </label>
                <select
                  value={form.property_id || ''}
                  onChange={(e) =>
                    setForm({ ...form, property_id: e.target.value || null })
                  }
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                >
                  <option value="">Interesse geral / ainda sem imóvel</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({formatCurrency(p.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Etapa do Funil
                </label>
                <select
                  value={form.stage}
                  onChange={(e) =>
                    setForm({ ...form, stage: e.target.value as LeadStage })
                  }
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                >
                  {LEAD_STAGES_ORDER.map((stage) => (
                    <option key={stage} value={stage}>
                      {LEAD_STAGE_META[stage].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Observações / Perfil de Busca
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Forma de pagamento, permuta, urgência, preferências..."
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-2xl app-pill px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Salvar Lead</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
