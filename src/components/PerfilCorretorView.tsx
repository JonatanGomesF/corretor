import React, { useEffect, useState } from 'react';
import {
  Award,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Globe,
  Loader2,
  Phone,
  Save,
  Upload,
  User,
} from 'lucide-react';
import type { Profile } from '../types/database';
import type { AccessEvaluation } from '../services/subscriptionService';
import { uploadImageToStorage } from '../services/realtorService';
import {
  formatDateBR,
  getPublicShowcaseUrl,
  sanitizeSlug,
} from '../utils/formatters';

interface PerfilCorretorViewProps {
  profile: Profile;
  access: AccessEvaluation | null;
  userId: string | null;
  isDemo: boolean;
  onRequireAuth: (reason?: string) => boolean;
  onSaveProfile: (
    patch: Partial<
      Pick<
        Profile,
        | 'full_name'
        | 'agency_name'
        | 'creci'
        | 'slug'
        | 'phone'
        | 'avatar_url'
        | 'bio'
      >
    >
  ) => Promise<void>;
  onOpenPaywall: () => void;
}

export const PerfilCorretorView: React.FC<PerfilCorretorViewProps> = ({
  profile,
  access,
  userId,
  isDemo,
  onRequireAuth,
  onSaveProfile,
  onOpenPaywall,
}) => {
  const [fullName, setFullName] = useState(profile.full_name);
  const [agencyName, setAgencyName] = useState(profile.agency_name || '');
  const [creci, setCreci] = useState(profile.creci || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [slug, setSlug] = useState(profile.slug || '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url || '');
  const [bio, setBio] = useState(profile.bio || '');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setFullName(profile.full_name);
    setAgencyName(profile.agency_name || '');
    setCreci(profile.creci || '');
    setPhone(profile.phone || '');
    setSlug(profile.slug || '');
    setAvatarUrl(profile.avatar_url || '');
    setBio(profile.bio || '');
  }, [profile]);

  const cleanSlugPreview = sanitizeSlug(slug) || profile.slug;
  const showcaseUrl = getPublicShowcaseUrl(cleanSlugPreview);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para enviar sua foto ou logotipo profissional.'
      ) ||
      !userId
    ) {
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const publicUrl = await uploadImageToStorage('avatars', userId, file);
      setAvatarUrl(publicUrl);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao enviar foto. Você pode colar uma URL direta.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para personalizar seu perfil, CRECI e link exclusivo da vitrine.'
      )
    ) {
      return;
    }

    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await onSaveProfile({
        full_name: fullName.trim(),
        agency_name: agencyName.trim(),
        creci: creci.trim(),
        phone: phone.trim(),
        slug: sanitizeSlug(slug),
        avatar_url: avatarUrl.trim(),
        bio: bio.trim(),
      });
      setSavedMsg('Perfil profissional e link da vitrine atualizados com sucesso!');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro ao atualizar perfil.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyUrl = async () => {
    if (
      !onRequireAuth(
        'Crie sua conta gratuita para copiar o link real da sua vitrine pública.'
      )
    ) {
      return;
    }
    try {
      await navigator.clipboard.writeText(showcaseUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('Copie o link da sua vitrine:', showcaseUrl);
    }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-white">
          Perfil do Corretor & Vitrine
        </h1>
        <p className="text-xs text-slate-400">
          Personalize sua marca, CRECI, WhatsApp e o endereço exclusivo da sua
          vitrine pública
        </p>
      </div>

      {/* Subscription Status Card */}
      {!isDemo && access && (
        <section className="rounded-3xl app-surface p-4 border-amber-500/25 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                {access.isAdmin
                  ? 'Conta Super Admin'
                  : access.status === 'active'
                  ? 'Plano Profissional Ativo'
                  : 'Período de Teste Gratuito'}
              </p>
              <p className="text-xs text-slate-300">
                {access.isAdmin
                  ? 'Acesso administrativo ilimitado.'
                  : access.status === 'active'
                  ? `Ativo${
                      access.subscription?.subscription_expires_at
                        ? ` até ${formatDateBR(
                            access.subscription.subscription_expires_at
                          )}`
                        : ''
                    } (${access.trialRemainingLabel || '30 dias'})`
                  : `Restam ${access.trialRemainingLabel || 'algumas horas'} do seu período de teste.`}
              </p>
            </div>
          </div>

          {!access.isAdmin && (
            <button
              type="button"
              onClick={onOpenPaywall}
              className="shrink-0 rounded-2xl bg-gradient-to-r from-amber-500 to-emerald-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:opacity-95 transition cursor-pointer"
            >
              {access.status === 'active'
                ? 'Renovar +30 dias via Pix'
                : 'Ativar Plano via Pix'}
            </button>
          )}
        </section>
      )}

      {/* Main Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl app-surface p-5 space-y-5"
      >
        {/* Avatar / Logo Upload */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-3xl border-2 border-amber-500/40 bg-slate-900 flex items-center justify-center">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <User className="h-8 w-8 text-slate-500" />
            )}
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25 transition cursor-pointer">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>
                  {uploading ? 'Enviando...' : 'Enviar Foto ou Logo'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
              <span className="text-[11px] text-slate-400">
                Ou informe uma URL direta abaixo
              </span>
            </div>

            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://... (URL da sua foto profissional ou logotipo)"
              className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Name & Agency */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Nome Profissional *
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex.: Ricardo Mendes"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Nome da Imobiliária / Marca
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                placeholder="Ex.: Mendes Prime Imóveis"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* CRECI & WhatsApp */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Número do CRECI
            </label>
            <div className="relative">
              <Award className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={creci}
                onChange={(e) => setCreci(e.target.value)}
                placeholder="Ex.: CRECI-SP 214.890-F"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              WhatsApp de Atendimento *
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(11) 99842-7710"
                className="w-full rounded-2xl border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-3.5 text-sm text-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Custom Public Slug */}
        <div className="rounded-2xl app-elevated p-4 space-y-2.5">
          <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Globe className="h-3.5 w-3.5" />
            Link Personalizado da Vitrine Pública (/imoveis/:slug)
          </label>

          <div className="flex items-center rounded-2xl border border-slate-700 bg-slate-950/90 overflow-hidden focus-within:border-amber-500">
            <span className="px-3 py-2.5 text-xs text-slate-500 bg-slate-900/90 border-r border-slate-800 shrink-0">
              /imoveis/
            </span>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="seu-nome-imoveis"
              className="w-full bg-transparent px-3 py-2.5 text-sm font-mono text-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="truncate font-mono text-[11px] text-emerald-400">
              {showcaseUrl}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1 rounded-xl app-pill px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:text-amber-300 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span className="text-emerald-400">Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
              <a
                href={`/imoveis/${profile.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl app-pill px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:border-amber-500/40"
              >
                <ExternalLink className="h-3 w-3" />
                <span>Abrir</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bio */}
        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Biografia Curta (exibida no topo da sua vitrine)
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Conte sua especialidade, regiões de atuação e diferenciais no atendimento..."
            className="w-full rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        {savedMsg && (
          <p className="rounded-2xl bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedMsg}</span>
          </p>
        )}

        {error && (
          <p className="rounded-2xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-300">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-400 px-6 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>Salvar Perfil Profissional</span>
          </button>
        </div>
      </form>
    </div>
  );
};
