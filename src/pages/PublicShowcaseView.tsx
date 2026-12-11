import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Award,
  Bath,
  BedDouble,
  Building2,
  Car,
  ChevronRight,
  Filter,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import {
  fetchPublicShowcaseBySlug,
  type PublicShowcaseData,
} from '../services/realtorService';
import type { PropertyPurpose, PropertyType } from '../types/database';
import {
  buildWhatsAppUrl,
  formatCurrency,
  PROPERTY_STATUS_META,
} from '../utils/formatters';

const PROPERTY_TYPES: PropertyType[] = [
  'Casa',
  'Apartamento',
  'Terreno',
  'Comercial',
  'Rural',
];

export const PublicShowcaseView: React.FC = () => {
  const { slug = '' } = useParams();
  const [data, setData] = useState<PublicShowcaseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Client filters
  const [purpose, setPurpose] = useState<'all' | PropertyPurpose>('all');
  const [type, setType] = useState<'all' | PropertyType>('all');
  const [neighborhood, setNeighborhood] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    fetchPublicShowcaseBySlug(slug)
      .then((res) => {
        if (!active) return;
        if (!res) {
          setNotFound(true);
        } else {
          setData(res);
        }
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const neighborhoods = useMemo(() => {
    if (!data) return [];
    const set = new Set<string>();
    data.properties.forEach((p) => {
      if (p.neighborhood) set.add(p.neighborhood);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data]);

  const filteredProperties = useMemo(() => {
    if (!data) return [];
    const min = minPrice ? Number(minPrice) : null;
    const max = maxPrice ? Number(maxPrice) : null;
    const q = search.trim().toLowerCase();

    return data.properties.filter((p) => {
      if (purpose !== 'all' && p.purpose !== purpose) return false;
      if (type !== 'all' && p.type !== type) return false;
      if (neighborhood !== 'all' && p.neighborhood !== neighborhood) return false;
      if (min !== null && Number.isFinite(min) && p.price < min) return false;
      if (max !== null && Number.isFinite(max) && p.price > max) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [data, purpose, type, neighborhood, minPrice, maxPrice, search]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        <p className="text-xs font-medium text-slate-400">
          Carregando catálogo exclusivo...
        </p>
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center px-4 text-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-3xl app-surface text-amber-400">
          <Building2 className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-extrabold text-white">
          Vitrine não encontrada
        </h1>
        <p className="max-w-sm text-xs text-slate-400 leading-relaxed">
          O link <span className="font-mono text-amber-300">/imoveis/{slug}</span>{' '}
          não corresponde a nenhum corretor ativo no momento.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition"
        >
          Ir para o ImobiPrime
        </Link>
      </div>
    );
  }

  const { realtor, isDemo } = data;
  const realtorWaUrl = buildWhatsAppUrl(
    realtor.phone,
    `Olá ${realtor.full_name}! Vi sua vitrine de imóveis online e gostaria de um atendimento personalizado.`
  );

  return (
    <div className="min-h-[100dvh] bg-[#070b14] text-slate-100">
      {/* Demo Showcase Strip */}
      {isDemo && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-center text-xs text-amber-200 flex flex-wrap items-center justify-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          <span>
            Esta é uma <strong>vitrine de demonstração</strong> do ImobiPrime.
          </span>
          <Link
            to="/"
            className="font-extrabold text-amber-300 underline hover:text-amber-200"
          >
            Crie a sua gratuitamente →
          </Link>
        </div>
      )}

      {/* Realtor Hero Header */}
      <header className="relative overflow-hidden border-b border-slate-800/80 bg-gradient-to-b from-[#0f1a30] via-[#0b1324] to-[#070b14]">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-3xl border-2 border-amber-400/50 bg-slate-900 shadow-xl shadow-black/40 flex items-center justify-center">
                {realtor.avatar_url ? (
                  <img
                    src={realtor.avatar_url}
                    alt={realtor.full_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-9 w-9 text-slate-400" />
                )}
              </div>

              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  {realtor.agency_name && (
                    <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                      {realtor.agency_name}
                    </span>
                  )}
                  {realtor.creci && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-800/90 border border-slate-700 px-2.5 py-0.5 text-[11px] font-bold text-slate-200">
                      <Award className="h-3 w-3 text-amber-400" />
                      {realtor.creci}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  {realtor.full_name}
                </h1>

                {realtor.bio && (
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {realtor.bio}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={realtorWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-500/25 hover:bg-emerald-400 transition"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Falar no WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Filters & Listings */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
        {/* Filter Bar */}
        <section className="rounded-3xl app-surface p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 rounded-2xl bg-slate-950/70 p-1 border border-slate-800">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'Venda', label: 'Comprar' },
                  { id: 'Aluguel', label: 'Alugar' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPurpose(tab.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-extrabold transition cursor-pointer ${
                    purpose === tab.id
                      ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <p className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-amber-400" />
              <span>
                {filteredProperties.length} imóvel(is) disponível(is)
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por bairro, cidade ou característica..."
                className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 py-2.5 pl-10 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>

            <select
              value={type}
              onChange={(e) =>
                setType(e.target.value as 'all' | PropertyType)
              }
              className="rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3 py-2.5 text-xs font-semibold text-slate-200 focus:border-amber-500 focus:outline-none"
            >
              <option value="all">Tipo: Todos</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              className="rounded-2xl border border-slate-700/80 bg-slate-900/90 px-3 py-2.5 text-xs font-semibold text-slate-200 focus:border-amber-500 focus:outline-none"
            >
              <option value="all">Bairro: Todos</option>
              {neighborhoods.map((nb) => (
                <option key={nb} value={nb}>
                  {nb}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="R$ Mín"
                className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 px-2.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="R$ Máx"
                className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 px-2.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Property Cards */}
        {filteredProperties.length === 0 ? (
          <div className="rounded-3xl app-surface p-12 text-center space-y-3">
            <Building2 className="mx-auto h-10 w-10 text-slate-600" />
            <p className="text-sm font-bold text-slate-300">
              Nenhum imóvel encontrado para os filtros selecionados.
            </p>
            <button
              type="button"
              onClick={() => {
                setPurpose('all');
                setType('all');
                setNeighborhood('all');
                setMinPrice('');
                setMaxPrice('');
                setSearch('');
              }}
              className="rounded-xl app-pill px-4 py-2 text-xs font-bold text-amber-300 hover:border-amber-500/40 cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredProperties.map((prop) => {
              const cover =
                prop.images?.[0] ||
                'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80';
              const statusStyle = PROPERTY_STATUS_META[prop.status];

              return (
                <Link
                  key={prop.id}
                  to={`/imoveis/${realtor.slug}/${prop.id}`}
                  className="group flex flex-col overflow-hidden rounded-3xl app-surface transition hover:-translate-y-1 hover:border-amber-500/40"
                >
                  <div className="relative h-56 w-full overflow-hidden bg-slate-900">
                    <img
                      src={cover}
                      alt={prop.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />

                    <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-950/80 backdrop-blur px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-amber-300 border border-amber-500/30">
                        {prop.purpose === 'Venda' ? 'Comprar' : 'Alugar'} •{' '}
                        {prop.type}
                      </span>
                      {prop.status === 'Reservado' && (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur ${statusStyle.badgeClass}`}
                        >
                          Reservado
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 left-3 right-3">
                      <p className="text-xl font-black tabular-nums text-white drop-shadow">
                        {formatCurrency(prop.price)}
                        {prop.purpose === 'Aluguel' && (
                          <span className="text-xs font-semibold text-slate-300">
                            /mês
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4 space-y-3">
                    <div>
                      <h2 className="line-clamp-2 text-base font-extrabold text-white group-hover:text-amber-300 transition leading-snug">
                        {prop.title}
                      </h2>
                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span className="truncate">
                          {prop.hide_exact_address || !prop.address
                            ? `${prop.neighborhood}, ${prop.city}`
                            : `${prop.address} — ${prop.neighborhood}`}
                        </span>
                      </p>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 rounded-2xl app-elevated p-2.5 text-center">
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

                    <div className="mt-auto flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs font-bold text-amber-400">
                      <span>Ver detalhes e agendar visita</span>
                      <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-800/80 py-6 text-center text-xs text-slate-500 px-4">
        <p>
          Catálogo oficial de{' '}
          <strong className="text-slate-300">
            {realtor.agency_name || realtor.full_name}
          </strong>
          {realtor.creci ? ` • ${realtor.creci}` : ''}
        </p>
        <p className="mt-1">
          Tecnologia{' '}
          <Link to="/" className="text-amber-400 hover:underline font-semibold">
            ImobiPrime SaaS
          </Link>
        </p>
      </footer>
    </div>
  );
};
