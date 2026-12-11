import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Bath,
  BedDouble,
  Building2,
  CalendarCheck2,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  User,
  X,
} from 'lucide-react';
import {
  fetchPublicPropertyDetail,
  submitPublicPropertyInquiry,
} from '../services/realtorService';
import type { Profile, Property } from '../types/database';
import {
  buildWhatsAppUrl,
  formatCurrency,
  getPublicPropertyUrl,
  PROPERTY_STATUS_META,
} from '../utils/formatters';

const tomorrowIso = () =>
  new Date(Date.now() + 86400_000).toISOString().slice(0, 10);

export const PublicPropertyDetailView: React.FC = () => {
  const { slug = '', imovelId = '' } = useParams();
  const [realtor, setRealtor] = useState<Profile | null>(null);
  const [property, setProperty] = useState<Property | null>(null);
  const [related, setRelated] = useState<Property[]>([]);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Gallery state
  const [activeImg, setActiveImg] = useState(0);

  // Visit / Lead capture modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [visitDate, setVisitDate] = useState(tomorrowIso());
  const [visitTime, setVisitTime] = useState('14:00');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setActiveImg(0);

    fetchPublicPropertyDetail(slug, imovelId)
      .then((res) => {
        if (!active) return;
        if (!res) {
          setNotFound(true);
        } else {
          setRealtor(res.realtor);
          setProperty(res.property);
          setRelated(res.related);
          setIsDemo(res.isDemo);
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
  }, [slug, imovelId]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        <p className="text-xs text-slate-400">Carregando detalhes do imóvel...</p>
      </div>
    );
  }

  if (notFound || !realtor || !property) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center px-4 text-center space-y-4">
        <Building2 className="h-10 w-10 text-amber-400" />
        <h1 className="text-xl font-extrabold text-white">
          Imóvel indisponível ou não encontrado
        </h1>
        <Link
          to={`/imoveis/${slug}`}
          className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-2.5 text-xs font-extrabold text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para a vitrine
        </Link>
      </div>
    );
  }

  const images =
    property.images && property.images.length > 0
      ? property.images
      : [
          'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
        ];

  const currentUrl = getPublicPropertyUrl(realtor.slug, property.id);
  const waMessage = [
    `Olá ${realtor.full_name}! Tenho interesse no imóvel:`,
    `*${property.title}*`,
    `Valor: ${formatCurrency(property.price)}${
      property.purpose === 'Aluguel' ? '/mês' : ''
    }`,
    `Link: ${currentUrl}`,
  ].join('\n');
  const waUrl = buildWhatsAppUrl(realtor.phone, waMessage);

  const locationDisplay =
    property.hide_exact_address || !property.address
      ? `${property.neighborhood}, ${property.city} (endereço exato informado na confirmação da visita)`
      : `${property.address} — ${property.neighborhood}, ${property.city}`;

  const handleOpenInquiry = () => {
    setSubmitted(false);
    setSubmitError(null);
    setModalOpen(true);
  };

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientPhone.trim()) {
      setSubmitError('Informe seu nome e WhatsApp para contato.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitPublicPropertyInquiry({
        realtorId: realtor.id,
        propertyId: property.id,
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        visitDate,
        visitTime,
        notes: notes.trim(),
        isDemo,
      });
      setSubmitted(true);
      setClientName('');
      setClientPhone('');
      setNotes('');
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Erro ao enviar solicitação. Tente novamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const prevPhoto = () =>
    setActiveImg((i) => (i === 0 ? images.length - 1 : i - 1));
  const nextPhoto = () =>
    setActiveImg((i) => (i === images.length - 1 ? 0 : i + 1));

  return (
    <div className="min-h-[100dvh] bg-[#070b14] text-slate-100 pb-16">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 app-glass">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            to={`/imoveis/${realtor.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl app-pill px-3 py-2 text-xs font-bold text-slate-200 hover:text-amber-300 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar à Vitrine</span>
          </Link>

          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline truncate text-xs font-bold text-slate-300">
              {realtor.agency_name || realtor.full_name}
            </span>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 transition"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 space-y-6">
        {/* Main Layout: Gallery + Conversion Sidebar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Gallery & Details */}
          <div className="lg:col-span-8 space-y-6">
            {/* Gallery */}
            <div className="space-y-3">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-slate-800 bg-slate-900 shadow-2xl">
                <img
                  src={images[activeImg]}
                  alt={`${property.title} — foto ${activeImg + 1}`}
                  className="h-full w-full object-cover"
                />

                <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-950/80 backdrop-blur px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300 border border-amber-500/35">
                    {property.purpose} • {property.type}
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold backdrop-blur ${
                      PROPERTY_STATUS_META[property.status].badgeClass
                    }`}
                  >
                    {property.status}
                  </span>
                </div>

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prevPhoto}
                      aria-label="Foto anterior"
                      className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-amber-500 hover:text-slate-950 transition cursor-pointer"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={nextPhoto}
                      aria-label="Próxima foto"
                      className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-amber-500 hover:text-slate-950 transition cursor-pointer"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                    <span className="absolute bottom-3 right-3 rounded-full bg-slate-950/80 px-3 py-1 text-xs font-bold text-slate-200">
                      {activeImg + 1} / {images.length}
                    </span>
                  </>
                )}
              </div>

              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setActiveImg(idx)}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-2xl border-2 transition cursor-pointer ${
                        idx === activeImg
                          ? 'border-amber-400 opacity-100'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Miniatura ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Title & Location */}
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {property.title}
              </h1>
              <p className="flex items-start gap-1.5 text-sm text-slate-300">
                <MapPin className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <span>{locationDisplay}</span>
              </p>
            </div>

            {/* Key Specs Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {[
                {
                  icon: Maximize2,
                  label: 'Área útil',
                  val: `${property.area_m2} m²`,
                },
                {
                  icon: BedDouble,
                  label: 'Quartos',
                  val: String(property.bedrooms),
                },
                {
                  icon: Crown,
                  label: 'Suítes',
                  val: String(property.suites),
                },
                {
                  icon: Bath,
                  label: 'Banheiros',
                  val: String(property.bathrooms),
                },
                {
                  icon: Car,
                  label: 'Vagas',
                  val: String(property.parking_spots),
                },
              ].map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-2xl app-surface p-3.5 text-center space-y-1"
                >
                  <spec.icon className="mx-auto h-4.5 w-4.5 text-amber-400" />
                  <p className="text-base font-black text-white">{spec.val}</p>
                  <p className="text-[11px] text-slate-400">{spec.label}</p>
                </div>
              ))}
            </div>

            {/* Description */}
            <section className="rounded-3xl app-surface p-5 sm:p-6 space-y-3">
              <h2 className="text-base font-extrabold text-white">
                Sobre este imóvel
              </h2>
              <p className="whitespace-pre-line text-sm text-slate-300 leading-relaxed">
                {property.description ||
                  'Entre em contato com o corretor para receber o memorial descritivo completo e mais detalhes deste imóvel.'}
              </p>
            </section>
          </div>

          {/* Right: Sticky Pricing & Actions Card */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="lg:sticky lg:top-20 space-y-4">
              <div className="rounded-3xl app-surface p-5 space-y-4 border-amber-500/25">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                    Valor de {property.purpose}
                  </p>
                  <p className="mt-1 text-3xl font-black tabular-nums text-white">
                    {formatCurrency(property.price)}
                    {property.purpose === 'Aluguel' && (
                      <span className="text-sm font-semibold text-slate-400">
                        /mês
                      </span>
                    )}
                  </p>
                </div>

                {(property.condo_fee > 0 || property.iptu > 0) && (
                  <div className="grid grid-cols-2 gap-2 rounded-2xl app-elevated p-3 text-xs">
                    <div>
                      <p className="text-slate-400">Condomínio</p>
                      <p className="font-bold text-white">
                        {property.condo_fee > 0
                          ? `${formatCurrency(property.condo_fee)}/mês`
                          : 'Isento'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">IPTU</p>
                      <p className="font-bold text-white">
                        {property.iptu > 0
                          ? `${formatCurrency(property.iptu)}/mês`
                          : 'Consultar'}
                      </p>
                    </div>
                  </div>
                )}

                {/* CTA 1: Schedule Visit / Lead Capture */}
                <button
                  type="button"
                  onClick={handleOpenInquiry}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 py-3.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition cursor-pointer"
                >
                  <CalendarCheck2 className="h-4.5 w-4.5" />
                  <span>Tenho Interesse / Agendar Visita</span>
                </button>

                {/* CTA 2: Direct WhatsApp */}
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 py-3.5 text-xs font-extrabold text-emerald-300 hover:bg-emerald-500/25 transition"
                >
                  <MessageCircle className="h-4.5 w-4.5" />
                  <span>Chamar no WhatsApp</span>
                </a>
              </div>

              {/* Realtor Card */}
              <div className="rounded-3xl app-surface p-4 flex items-center gap-3.5">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-amber-500/40 bg-slate-900 flex items-center justify-center">
                  {realtor.avatar_url ? (
                    <img
                      src={realtor.avatar_url}
                      alt={realtor.full_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-6 w-6 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-white">
                    {realtor.full_name}
                  </p>
                  {realtor.agency_name && (
                    <p className="truncate text-xs text-slate-400">
                      {realtor.agency_name}
                    </p>
                  )}
                  {realtor.creci && (
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-amber-300">
                      <Award className="h-3 w-3" />
                      {realtor.creci}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Related properties */}
        {related.length > 0 && (
          <section className="pt-4 space-y-4">
            <h2 className="text-lg font-extrabold text-white">
              Outros imóveis de {realtor.full_name}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={`/imoveis/${realtor.slug}/${item.id}`}
                  className="group overflow-hidden rounded-3xl app-surface hover:border-amber-500/40 transition"
                >
                  <div className="h-40 w-full overflow-hidden bg-slate-900">
                    <img
                      src={
                        item.images?.[0] ||
                        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80'
                      }
                      alt={item.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5 space-y-1">
                    <p className="text-sm font-black text-amber-300">
                      {formatCurrency(item.price)}
                    </p>
                    <p className="line-clamp-1 text-xs font-bold text-white">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {item.neighborhood}, {item.city}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Modal: Tenho Interesse / Agendar Visita */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 overflow-y-auto">
          <div className="relative my-auto w-full max-w-md rounded-3xl app-surface p-5 sm:p-6 shadow-2xl border-amber-500/25">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-xl app-pill text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {submitted ? (
              <div className="py-6 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold text-white">
                    Solicitação Enviada!
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {isDemo
                      ? 'No modo real, este agendamento é salvo automaticamente no CRM de Leads e na Agenda de Visitas do corretor no Supabase!'
                      : `Seu interesse e pedido de visita foram registrados na agenda de ${realtor.full_name}. Em breve você receberá a confirmação no WhatsApp.`}
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-xs font-extrabold text-slate-950 hover:bg-emerald-400 transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Agilizar pelo WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-2xl app-pill py-2.5 text-xs font-bold text-slate-300 hover:text-white cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="pr-8">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    Agendamento Rápido
                  </p>
                  <h2 className="mt-0.5 text-lg font-extrabold text-white">
                    Tenho Interesse / Agendar Visita
                  </h2>
                  <p className="mt-1 text-xs text-slate-400 line-clamp-1">
                    {property.title}
                  </p>
                </div>

                <form onSubmit={handleSubmitInquiry} className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Seu Nome *
                    </label>
                    <input
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Ex.: Mariana Costa"
                      className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Seu WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Melhor Dia *
                      </label>
                      <input
                        type="date"
                        required
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Melhor Horário *
                      </label>
                      <input
                        type="time"
                        required
                        value={visitTime}
                        onChange={(e) => setVisitTime(e.target.value)}
                        className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Mensagem (opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ex.: Gostaria de saber se aceita financiamento ou permuta."
                      className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                    />
                  </div>

                  {submitError && (
                    <p className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Registrando agendamento...</span>
                      </>
                    ) : (
                      <>
                        <CalendarCheck2 className="h-4 w-4" />
                        <span>Confirmar Pedido de Visita</span>
                      </>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
