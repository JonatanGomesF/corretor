import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import type {
  Lead,
  Profile,
  Property,
  Visit,
  VisitInput,
  VisitStatus,
} from '../types/database';
import {
  buildWhatsAppUrl,
  formatDateBR,
  VISIT_STATUS_META,
} from '../utils/formatters';

interface VisitasViewProps {
  profile: Profile;
  visits: Visit[];
  properties: Property[];
  leads: Lead[];
  onRequireAuth: (reason?: string) => boolean;
  onCreateVisit: (input: VisitInput) => Promise<void>;
  onUpdateVisit: (id: string, patch: Partial<VisitInput>) => Promise<void>;
  onDeleteVisit: (id: string) => Promise<void>;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export const VisitasView: React.FC<VisitasViewProps> = ({
  profile,
  visits,
  properties,
  leads,
  onRequireAuth,
  onCreateVisit,
  onUpdateVisit,
  onDeleteVisit,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | VisitStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VisitInput>({
    property_id: properties[0]?.id || '',
    lead_id: null,
    client_name: '',
    client_phone: '',
    visit_date: todayIso(),
    visit_time: '14:00',
    status: 'scheduled',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const propertyById = useMemo(() => {
    const map = new Map<string, Property>();
    properties.forEach((p) => map.set(p.id, p));
    return map;
  }, [properties]);

  const filteredVisits = useMemo(() => {
    return visits
      .filter((v) => statusFilter === 'all' || v.status === statusFilter)
      .sort((a, b) =>
        `${a.visit_date} ${a.visit_time}`.localeCompare(
          `${b.visit_date} ${b.visit_time}`
        )
      );
  }, [visits, statusFilter]);

  const openNewVisit = () => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para agendar visitas e enviar confirmações aos seus clientes.'
      )
    ) {
      return;
    }
    setEditingId(null);
    setForm({
      property_id: properties[0]?.id || '',
      lead_id: null,
      client_name: '',
      client_phone: '',
      visit_date: todayIso(),
      visit_time: '14:00',
      status: 'scheduled',
      notes: '',
    });
    setError(null);
    setModalOpen(true);
  };

  const openEditVisit = (visit: Visit) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para remarcar ou editar visitas.'
      )
    ) {
      return;
    }
    setEditingId(visit.id);
    setForm({
      property_id: visit.property_id,
      lead_id: visit.lead_id,
      client_name: visit.client_name,
      client_phone: visit.client_phone,
      visit_date: visit.visit_date,
      visit_time: visit.visit_time,
      status: visit.status,
      notes: visit.notes,
    });
    setError(null);
    setModalOpen(true);
  };

  const handleSelectLeadPreset = (leadId: string) => {
    const found = leads.find((l) => l.id === leadId);
    if (!found) {
      setForm((prev) => ({ ...prev, lead_id: null }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      lead_id: found.id,
      client_name: found.name,
      client_phone: found.phone,
      property_id: found.property_id || prev.property_id,
    }));
  };

  const handleStatusChange = async (id: string, status: VisitStatus) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para atualizar o status das visitas.'
      )
    ) {
      return;
    }
    await onUpdateVisit(id, { status });
  };

  const handleDelete = async (visit: Visit) => {
    if (!onRequireAuth('Crie sua conta gratuita para excluir agendamentos.')) {
      return;
    }
    if (!window.confirm(`Remover a visita de "${visit.client_name}"?`)) return;
    await onDeleteVisit(visit.id);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.property_id) {
      setError('Selecione um imóvel cadastrado para a visita.');
      return;
    }
    if (!form.client_name.trim() || !form.visit_date || !form.visit_time) {
      setError('Preencha nome do cliente, data e horário.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload: VisitInput = {
        ...form,
        client_name: form.client_name.trim(),
        client_phone: form.client_phone.trim(),
        notes: form.notes.trim(),
      };
      if (editingId) {
        await onUpdateVisit(editingId, payload);
      } else {
        await onCreateVisit(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar visita.');
    } finally {
      setSaving(false);
    }
  };

  const buildVisitConfirmationUrl = (visit: Visit, prop?: Property) => {
    const addressText = prop
      ? prop.address
        ? `${prop.address} — ${prop.neighborhood}, ${prop.city}`
        : `${prop.neighborhood}, ${prop.city}`
      : 'Endereço a confirmar';

    const message = [
      `Olá ${visit.client_name}! Aqui é ${profile.full_name}${
        profile.creci ? ` (${profile.creci})` : ''
      }.`,
      `Confirmando nossa visita agendada:`,
      `• Imóvel: ${prop?.title || 'Imóvel selecionado'}`,
      `• Data: ${formatDateBR(visit.visit_date)} às ${visit.visit_time}`,
      `• Endereço: ${addressText}`,
      `Qualquer imprevisto, pode me chamar por aqui. Até lá!`,
    ].join('\n');

    return buildWhatsAppUrl(visit.client_phone, message);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            Agenda de Visitas
          </h1>
          <p className="text-xs text-slate-400">
            Organize horários, acompanhe realizações e envie endereço via
            WhatsApp
          </p>
        </div>

        <button
          type="button"
          onClick={openNewVisit}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Agendar Visita</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: `Todas (${visits.length})` },
            {
              id: 'scheduled',
              label: `Agendadas (${
                visits.filter((v) => v.status === 'scheduled').length
              })`,
            },
            {
              id: 'completed',
              label: `Realizadas (${
                visits.filter((v) => v.status === 'completed').length
              })`,
            },
            {
              id: 'canceled',
              label: `Canceladas (${
                visits.filter((v) => v.status === 'canceled').length
              })`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-amber-500 text-slate-950'
                : 'app-pill text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Visit Cards */}
      {filteredVisits.length === 0 ? (
        <div className="rounded-3xl app-surface p-10 text-center space-y-2">
          <CalendarClock className="mx-auto h-9 w-9 text-slate-600" />
          <p className="text-sm font-bold text-slate-300">
            Nenhuma visita encontrada neste filtro.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {filteredVisits.map((visit) => {
            const prop = propertyById.get(visit.property_id);
            const meta = VISIT_STATUS_META[visit.status];
            const waUrl = buildVisitConfirmationUrl(visit, prop);

            return (
              <div
                key={visit.id}
                className="rounded-3xl app-surface p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex flex-col items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-center shrink-0">
                      <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDateBR(visit.visit_date).slice(0, 5)}
                      </span>
                      <span className="mt-0.5 text-sm font-black tabular-nums text-white flex items-center gap-1">
                        <Clock className="h-3 w-3 text-amber-400" />
                        {visit.visit_time}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-white">
                        {visit.client_name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                        <Phone className="h-3 w-3 text-slate-500" />
                        <span>{visit.client_phone || 'Sem telefone'}</span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                </div>

                {prop && (
                  <div className="rounded-2xl app-elevated p-3 space-y-1">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-amber-300 truncate">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{prop.title}</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                      <MapPin className="h-3 w-3 shrink-0 text-slate-500" />
                      <span className="truncate">
                        {prop.address
                          ? `${prop.address} — ${prop.neighborhood}, ${prop.city}`
                          : `${prop.neighborhood}, ${prop.city}`}
                      </span>
                    </p>
                  </div>
                )}

                {visit.notes && (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {visit.notes}
                  </p>
                )}

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>Confirmar / Enviar Endereço</span>
                  </a>

                  {visit.status === 'scheduled' && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handleStatusChange(visit.id, 'completed')
                        }
                        title="Marcar como Realizada"
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-500/15 border border-sky-500/30 px-3 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/25 transition cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Realizada</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleStatusChange(visit.id, 'canceled')}
                        title="Cancelar Visita"
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 border border-rose-500/30 px-2.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25 transition cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3 pt-1 border-t border-slate-800/80 text-[11px]">
                  <button
                    type="button"
                    onClick={() => openEditVisit(visit)}
                    className="inline-flex items-center gap-1 text-slate-400 hover:text-amber-300 cursor-pointer"
                  >
                    <Edit3 className="h-3 w-3" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(visit)}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Excluir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Create / Edit Visit */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 overflow-y-auto">
          <div className="relative my-auto w-full max-w-md rounded-3xl app-surface p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-extrabold text-white">
                {editingId ? 'Editar Visita' : 'Agendar Nova Visita'}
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
              {leads.length > 0 && !editingId && (
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Puxar dados de um Lead (opcional)
                  </label>
                  <select
                    value={form.lead_id || ''}
                    onChange={(e) => handleSelectLeadPreset(e.target.value)}
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="">Preencher manualmente</option>
                    {leads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.phone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Imóvel da Visita *
                </label>
                <select
                  required
                  value={form.property_id}
                  onChange={(e) =>
                    setForm({ ...form, property_id: e.target.value })
                  }
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                >
                  <option value="">Selecione um imóvel...</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} — {p.neighborhood}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Nome do Cliente *
                </label>
                <input
                  type="text"
                  required
                  value={form.client_name}
                  onChange={(e) =>
                    setForm({ ...form, client_name: e.target.value })
                  }
                  placeholder="Ex.: Eduardo Ferreira"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  WhatsApp do Cliente
                </label>
                <input
                  type="tel"
                  value={form.client_phone}
                  onChange={(e) =>
                    setForm({ ...form, client_phone: e.target.value })
                  }
                  placeholder="(11) 99999-9999"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Data *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.visit_date}
                    onChange={(e) =>
                      setForm({ ...form, visit_date: e.target.value })
                    }
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Horário *
                  </label>
                  <input
                    type="time"
                    required
                    value={form.visit_time}
                    onChange={(e) =>
                      setForm({ ...form, visit_time: e.target.value })
                    }
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as VisitStatus })
                  }
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                >
                  <option value="scheduled">Agendada</option>
                  <option value="completed">Realizada</option>
                  <option value="canceled">Cancelada</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Observações (chaves, portaria, etc.)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Ex.: Autorizar entrada na portaria com nome completo"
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
                  <span>Salvar Visita</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
