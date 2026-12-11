import React, { useMemo, useState } from 'react';
import {
  Bath,
  BedDouble,
  Building2,
  Car,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  Profile,
  Property,
  PropertyInput,
  PropertyPurpose,
  PropertyStatus,
  PropertyType,
} from '../types/database';
import { uploadImageToStorage } from '../services/realtorService';
import {
  buildWhatsAppUrl,
  formatCurrency,
  getPublicPropertyUrl,
  PROPERTY_STATUS_META,
} from '../utils/formatters';

interface ImoveisViewProps {
  profile: Profile;
  properties: Property[];
  userId: string | null;
  onRequireAuth: (reason?: string) => boolean;
  onCreateProperty: (input: PropertyInput) => Promise<void>;
  onUpdateProperty: (id: string, patch: Partial<PropertyInput>) => Promise<void>;
  onDeleteProperty: (id: string) => Promise<void>;
}

const PROPERTY_TYPES: PropertyType[] = [
  'Casa',
  'Apartamento',
  'Terreno',
  'Comercial',
  'Rural',
];
const PROPERTY_PURPOSES: PropertyPurpose[] = ['Venda', 'Aluguel'];
const PROPERTY_STATUSES: PropertyStatus[] = [
  'Disponível',
  'Reservado',
  'Vendido',
  'Alugado',
];

const EMPTY_FORM: PropertyInput = {
  title: '',
  type: 'Apartamento',
  purpose: 'Venda',
  price: 0,
  condo_fee: 0,
  iptu: 0,
  city: '',
  neighborhood: '',
  address: '',
  hide_exact_address: true,
  area_m2: 0,
  bedrooms: 0,
  suites: 0,
  bathrooms: 0,
  parking_spots: 0,
  description: '',
  images: [],
  status: 'Disponível',
  is_published: true,
};

export const ImoveisView: React.FC<ImoveisViewProps> = ({
  profile,
  properties,
  userId,
  onRequireAuth,
  onCreateProperty,
  onUpdateProperty,
  onDeleteProperty,
}) => {
  const [search, setSearch] = useState('');
  const [purposeFilter, setPurposeFilter] = useState<'all' | PropertyPurpose>(
    'all'
  );
  const [typeFilter, setTypeFilter] = useState<'all' | PropertyType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PropertyStatus>(
    'all'
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PropertyInput>(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return properties.filter((p) => {
      if (purposeFilter !== 'all' && p.purpose !== purposeFilter) return false;
      if (typeFilter !== 'all' && p.type !== typeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q)
      );
    });
  }, [properties, search, purposeFilter, typeFilter, statusFilter]);

  const openNewModal = () => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para cadastrar novos imóveis na sua carteira.'
      )
    ) {
      return;
    }
    setEditingId(null);
    setForm(EMPTY_FORM);
    setImageUrlInput('');
    setUploadNotice(null);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (prop: Property) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para editar informações e fotos de imóveis.'
      )
    ) {
      return;
    }
    setEditingId(prop.id);
    setForm({
      title: prop.title,
      type: prop.type,
      purpose: prop.purpose,
      price: prop.price,
      condo_fee: prop.condo_fee,
      iptu: prop.iptu,
      city: prop.city,
      neighborhood: prop.neighborhood,
      address: prop.address,
      hide_exact_address: prop.hide_exact_address,
      area_m2: prop.area_m2,
      bedrooms: prop.bedrooms,
      suites: prop.suites,
      bathrooms: prop.bathrooms,
      parking_spots: prop.parking_spots,
      description: prop.description,
      images: prop.images || [],
      status: prop.status,
      is_published: prop.is_published,
    });
    setImageUrlInput('');
    setUploadNotice(null);
    setError(null);
    setModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (
      !onRequireAuth(
        'Faça login para fazer upload de fotos dos seus imóveis.'
      ) ||
      !userId
    ) {
      return;
    }

    setUploading(true);
    setUploadNotice(null);
    const uploadedUrls: string[] = [];
    let failedMsg: string | null = null;

    for (const file of files) {
      try {
        const url = await uploadImageToStorage('property-images', userId, file);
        uploadedUrls.push(url);
      } catch (err) {
        failedMsg =
          err instanceof Error
            ? err.message
            : 'Falha ao enviar foto para o Storage. Use o campo de URL abaixo.';
      }
    }

    if (uploadedUrls.length > 0) {
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls],
      }));
    }
    if (failedMsg) {
      setUploadNotice(failedMsg);
    }
    setUploading(false);
    e.target.value = '';
  };

  const handleAddImageUrl = () => {
    const clean = imageUrlInput.trim();
    if (!clean) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, clean],
    }));
    setImageUrlInput('');
  };

  const handleRemoveImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.city.trim() || !form.neighborhood.trim()) {
      setError('Preencha Título, Cidade e Bairro.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload: PropertyInput = {
        ...form,
        title: form.title.trim(),
        city: form.city.trim(),
        neighborhood: form.neighborhood.trim(),
        address: form.address.trim(),
        description: form.description.trim(),
        price: Number(form.price) || 0,
        condo_fee: Number(form.condo_fee) || 0,
        iptu: Number(form.iptu) || 0,
        area_m2: Number(form.area_m2) || 0,
        bedrooms: Number(form.bedrooms) || 0,
        suites: Number(form.suites) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        parking_spots: Number(form.parking_spots) || 0,
      };

      if (editingId) {
        await onUpdateProperty(editingId, payload);
      } else {
        await onCreateProperty(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao salvar imóvel.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (prop: Property) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para publicar ou ocultar imóveis na vitrine pública.'
      )
    ) {
      return;
    }
    await onUpdateProperty(prop.id, { is_published: !prop.is_published });
  };

  const handleDelete = async (prop: Property) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para excluir imóveis da sua carteira.'
      )
    ) {
      return;
    }
    if (!window.confirm(`Deseja realmente excluir "${prop.title}"?`)) return;
    await onDeleteProperty(prop.id);
  };

  const handleCopyDirectLink = async (prop: Property) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para copiar e compartilhar links reais dos seus imóveis.'
      )
    ) {
      return;
    }
    const url = getPublicPropertyUrl(profile.slug, prop.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(prop.id);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      window.prompt('Copie o link direto do imóvel:', url);
    }
  };

  const handleShareWhatsApp = (prop: Property) => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para compartilhar imóveis da sua vitrine real no WhatsApp.'
      )
    ) {
      return;
    }
    const url = getPublicPropertyUrl(profile.slug, prop.id);
    const msg = [
      `*${prop.title}*`,
      `${prop.type} para ${prop.purpose} • ${prop.neighborhood}, ${prop.city}`,
      `Valor: ${formatCurrency(prop.price)}${
        prop.purpose === 'Aluguel' ? '/mês' : ''
      }`,
      prop.area_m2 ? `Área: ${prop.area_m2} m²` : '',
      `Confira fotos e agende sua visita: ${url}`,
    ]
      .filter(Boolean)
      .join('\n');

    window.open(buildWhatsAppUrl('', msg), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-white">
            Meus Imóveis
          </h1>
          <p className="text-xs text-slate-400">
            {properties.length} imóvel(is) na carteira •{' '}
            {properties.filter((p) => p.is_published).length} publicado(s) na
            vitrine
          </p>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Cadastrar Imóvel</span>
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-3xl app-surface p-3.5 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, bairro, cidade ou tipo..."
            className="w-full rounded-2xl border border-slate-700/70 bg-slate-900/80 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select
            value={purposeFilter}
            onChange={(e) =>
              setPurposeFilter(e.target.value as 'all' | PropertyPurpose)
            }
            className="rounded-xl border border-slate-700/70 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-amber-500 focus:outline-none"
          >
            <option value="all">Todas finalidades</option>
            {PROPERTY_PURPOSES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'all' | PropertyType)
            }
            className="rounded-xl border border-slate-700/70 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-amber-500 focus:outline-none"
          >
            <option value="all">Todos os tipos</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | PropertyStatus)
            }
            className="rounded-xl border border-slate-700/70 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-amber-500 focus:outline-none"
          >
            <option value="all">Todos os status</option>
            {PROPERTY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Property Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl app-surface p-10 text-center space-y-3">
          <Building2 className="mx-auto h-10 w-10 text-slate-600" />
          <p className="text-sm font-bold text-slate-300">
            Nenhum imóvel encontrado com esses filtros.
          </p>
          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-500/30 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/30 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Cadastrar primeiro imóvel
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((prop) => {
            const cover =
              prop.images?.[0] ||
              'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80';
            const statusStyle = PROPERTY_STATUS_META[prop.status];

            return (
              <article
                key={prop.id}
                className="group flex flex-col overflow-hidden rounded-3xl app-surface transition hover:border-amber-500/35"
              >
                {/* Cover Image */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-900">
                  <img
                    src={cover}
                    alt={prop.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-slate-950/80 backdrop-blur px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300 border border-amber-500/30">
                        {prop.purpose}
                      </span>
                      <span className="rounded-full bg-slate-950/80 backdrop-blur px-2.5 py-0.5 text-[10px] font-bold text-slate-200 border border-slate-700">
                        {prop.type}
                      </span>
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur ${statusStyle.badgeClass}`}
                    >
                      {prop.status}
                    </span>
                  </div>

                  {/* Price & Publish Badge */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-lg font-black tabular-nums text-white drop-shadow">
                        {formatCurrency(prop.price)}
                        {prop.purpose === 'Aluguel' && (
                          <span className="text-xs font-semibold text-slate-300">
                            /mês
                          </span>
                        )}
                      </p>
                      {(prop.condo_fee > 0 || prop.iptu > 0) && (
                        <p className="text-[10px] text-slate-300">
                          {prop.condo_fee > 0
                            ? `Cond. ${formatCurrency(prop.condo_fee)}`
                            : ''}
                          {prop.condo_fee > 0 && prop.iptu > 0 ? ' • ' : ''}
                          {prop.iptu > 0
                            ? `IPTU ${formatCurrency(prop.iptu)}`
                            : ''}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTogglePublished(prop)}
                      title={
                        prop.is_published
                          ? 'Visível na vitrine pública'
                          : 'Oculto da vitrine pública'
                      }
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold border transition cursor-pointer ${
                        prop.is_published
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-900/85 text-slate-400 border-slate-700'
                      }`}
                    >
                      {prop.is_published ? (
                        <>
                          <Eye className="h-3 w-3" />
                          <span>Na Vitrine</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" />
                          <span>Oculto</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-4 space-y-3">
                  <div>
                    <h3 className="line-clamp-2 text-sm font-extrabold text-white leading-snug">
                      {prop.title}
                    </h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-400 truncate">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>
                        {prop.neighborhood}, {prop.city}
                      </span>
                    </p>
                  </div>

                  {/* Specs */}
                  <div className="grid grid-cols-4 gap-1.5 rounded-2xl app-elevated p-2 text-center">
                    <div>
                      <Maximize2 className="mx-auto h-3.5 w-3.5 text-slate-400" />
                      <p className="mt-0.5 text-[11px] font-bold text-white">
                        {prop.area_m2}m²
                      </p>
                    </div>
                    <div>
                      <BedDouble className="mx-auto h-3.5 w-3.5 text-slate-400" />
                      <p className="mt-0.5 text-[11px] font-bold text-white">
                        {prop.bedrooms} qto
                      </p>
                    </div>
                    <div>
                      <Bath className="mx-auto h-3.5 w-3.5 text-slate-400" />
                      <p className="mt-0.5 text-[11px] font-bold text-white">
                        {prop.bathrooms} ban
                      </p>
                    </div>
                    <div>
                      <Car className="mx-auto h-3.5 w-3.5 text-slate-400" />
                      <p className="mt-0.5 text-[11px] font-bold text-white">
                        {prop.parking_spots} vag
                      </p>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="mt-auto grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(prop)}
                      className="flex items-center justify-center gap-1.5 rounded-xl app-pill py-2 text-[11px] font-bold text-slate-200 hover:text-amber-300 transition cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Editar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyDirectLink(prop)}
                      className="flex items-center justify-center gap-1.5 rounded-xl app-pill py-2 text-[11px] font-bold text-slate-200 hover:text-sky-300 transition cursor-pointer"
                    >
                      {copiedId === prop.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-400">Copiado!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copiar Link</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareWhatsApp(prop)}
                      className="col-span-2 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 py-2 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25 transition cursor-pointer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>Compartilhar no WhatsApp</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[11px]">
                    <a
                      href={`/imoveis/${profile.slug}/${prop.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-400 hover:underline font-semibold"
                    >
                      Ver página pública →
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDelete(prop)}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Property Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
          <div className="relative my-auto w-full max-w-2xl rounded-3xl app-surface p-5 sm:p-6 shadow-2xl max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800">
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  {editingId ? 'Editar Imóvel' : 'Cadastrar Novo Imóvel'}
                </h2>
                <p className="text-xs text-slate-400">
                  Preencha os detalhes para exibir na sua vitrine profissional
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl app-pill text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {/* Title */}
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Título do Anúncio *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex.: Apartamento 3 Suítes com Varanda Gourmet — Moema"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Type, Purpose, Status */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Tipo
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm({ ...form, type: e.target.value as PropertyType })
                    }
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    {PROPERTY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Finalidade
                  </label>
                  <select
                    value={form.purpose}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        purpose: e.target.value as PropertyPurpose,
                      })
                    }
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    {PROPERTY_PURPOSES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as PropertyStatus,
                      })
                    }
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    {PROPERTY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Financial values */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Preço (R$) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    required
                    value={form.price || ''}
                    onChange={(e) =>
                      setForm({ ...form, price: Number(e.target.value) })
                    }
                    placeholder="850000"
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Condomínio (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={form.condo_fee || ''}
                    onChange={(e) =>
                      setForm({ ...form, condo_fee: Number(e.target.value) })
                    }
                    placeholder="1200"
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    IPTU mensal (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={form.iptu || ''}
                    onChange={(e) =>
                      setForm({ ...form, iptu: Number(e.target.value) })
                    }
                    placeholder="380"
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Location */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Cidade *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="São Paulo"
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Bairro *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.neighborhood}
                    onChange={(e) =>
                      setForm({ ...form, neighborhood: e.target.value })
                    }
                    placeholder="Jardins"
                    className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Endereço Completo (para visitas e controle interno)
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  placeholder="Ex.: Alameda Lorena, 1420 — Apto 82"
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
                <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.hide_exact_address}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        hide_exact_address: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-600 accent-amber-500"
                  />
                  <span>
                    Ocultar rua exata no link público (exibir apenas bairro e
                    cidade)
                  </span>
                </label>
              </div>

              {/* Features */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                  { label: 'Área (m²)', key: 'area_m2' as const },
                  { label: 'Quartos', key: 'bedrooms' as const },
                  { label: 'Suítes', key: 'suites' as const },
                  { label: 'Banheiros', key: 'bathrooms' as const },
                  { label: 'Vagas', key: 'parking_spots' as const },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form[field.key]}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          [field.key]: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              {/* Description */}
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Descrição Completa
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Destaque diferenciais, posição solar, acabamentos, área de lazer e proximidade de serviços..."
                  className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
              </div>

              {/* Multi-Photo Upload + URL Fallback */}
              <div className="rounded-2xl app-elevated p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      <ImagePlus className="h-4 w-4 text-amber-400" />
                      Fotos do Imóvel ({form.images.length})
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Envie várias fotos pelo Supabase Storage ou cole URLs
                    </p>
                  </div>

                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 border border-amber-500/35 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/30 transition cursor-pointer">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploading ? 'Enviando...' : 'Upload Fotos'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploading}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {/* Fallback URL input */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Ou cole a URL de uma imagem (https://...)"
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="rounded-xl app-pill px-3 py-2 text-xs font-bold text-slate-200 hover:text-amber-300 cursor-pointer"
                  >
                    Adicionar URL
                  </button>
                </div>

                {uploadNotice && (
                  <p className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2 text-[11px] text-amber-300">
                    {uploadNotice}
                  </p>
                )}

                {form.images.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-700 bg-slate-950"
                      >
                        <img
                          src={url}
                          alt={`Foto ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {idx === 0 && (
                          <span className="absolute left-1.5 top-1.5 rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">
                            Capa
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label="Remover foto"
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-lg bg-slate-950/85 text-rose-400 hover:bg-rose-500 hover:text-white transition cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Publish Switch */}
              <div className="flex items-center justify-between rounded-2xl app-elevated px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-white">
                    Publicar na Vitrine Pública
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Imóveis Disponíveis ou Reservados aparecem no seu catálogo
                    online
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.is_published}
                  onClick={() =>
                    setForm({ ...form, is_published: !form.is_published })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition cursor-pointer ${
                    form.is_published ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition mt-0.5 ${
                      form.is_published ? 'translate-x-5.5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              {error && (
                <p className="rounded-2xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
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
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingId ? 'Salvar Alterações' : 'Salvar Imóvel'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
