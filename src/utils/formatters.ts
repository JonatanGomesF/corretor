import type { LeadStage, PropertyStatus, VisitStatus } from '../types/database';

export function formatCurrency(value: number | null | undefined): string {
  const num = Number(value || 0);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatCurrencyExact(value: number | null | undefined): string {
  const num = Number(value || 0);
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000) {
    return `R$ ${(value / 1_000_000).toLocaleString('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    })}M`;
  }
  if (value >= 1_000) {
    return `R$ ${(value / 1_000).toLocaleString('pt-BR', {
      maximumFractionDigits: 0,
    })} mil`;
  }
  return formatCurrency(value);
}

export function formatDateBR(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return '—';
  // Handle YYYY-MM-DD safely without timezone shift
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) {
    const [y, m, d] = isoOrDate.split('-');
    return `${d}/${m}/${y}`;
  }
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function sanitizeSlug(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function normalizeWhatsAppDigits(phone: string | null | undefined): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const digits = normalizeWhatsAppDigits(phone);
  const encoded = encodeURIComponent(message);
  if (!digits) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function getPublicShowcaseUrl(slug: string): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://imobiprime.app';
  return `${origin}/imoveis/${slug}`;
}

export function getPublicPropertyUrl(slug: string, propertyId: string): string {
  return `${getPublicShowcaseUrl(slug)}/${propertyId}`;
}

export const LEAD_STAGE_META: Record<
  LeadStage,
  { label: string; badgeClass: string; dotClass: string }
> = {
  new: {
    label: 'Novo Lead',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    dotClass: 'bg-sky-400',
  },
  contacted: {
    label: 'Em Atendimento',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    dotClass: 'bg-indigo-400',
  },
  visit: {
    label: 'Visita Agendada',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
  },
  proposal: {
    label: 'Proposta',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    dotClass: 'bg-violet-400',
  },
  closed: {
    label: 'Fechado',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
  },
  lost: {
    label: 'Perdido',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dotClass: 'bg-rose-400',
  },
};

export const LEAD_STAGES_ORDER: LeadStage[] = [
  'new',
  'contacted',
  'visit',
  'proposal',
  'closed',
  'lost',
];

export const PROPERTY_STATUS_META: Record<
  PropertyStatus,
  { badgeClass: string }
> = {
  Disponível: {
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  Reservado: {
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  Vendido: {
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  Alugado: {
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  },
};

export const VISIT_STATUS_META: Record<
  VisitStatus,
  { label: string; badgeClass: string }
> = {
  scheduled: {
    label: 'Agendada',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  completed: {
    label: 'Realizada',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  canceled: {
    label: 'Cancelada',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
};
