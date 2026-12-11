import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthEmailScreenProps {
  initialMode?: 'login' | 'signup';
  reason?: string | null;
  onClose?: () => void;
  onAuthenticated?: () => void;
}

export const AuthEmailScreen: React.FC<AuthEmailScreenProps> = ({
  initialMode = 'signup',
  reason,
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [creci, setCreci] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!isSupabaseConfigured || !supabase) {
      setError(
        'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env para habilitar o login e cadastro real no Supabase.'
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInErr) {
          throw new Error(
            signInErr.message === 'Invalid login credentials'
              ? 'E-mail ou senha incorretos.'
              : signInErr.message
          );
        }
        onAuthenticated?.();
      } else {
        if (!fullName.trim()) {
          throw new Error('Informe seu nome completo ou nome da imobiliária.');
        }
        if (password.length < 6) {
          throw new Error('A senha deve ter no mínimo 6 caracteres.');
        }

        // Cria a conta já confirmada via API (sem exigir confirmação por e-mail)
        const signupRes = await fetch('/api/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            password,
            fullName: fullName.trim(),
            creci: creci.trim(),
            phone: phone.trim(),
          }),
        });

        if (signupRes.ok) {
          const { error: autoLoginErr } =
            await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password,
            });
          if (autoLoginErr) {
            throw new Error(autoLoginErr.message);
          }
          onAuthenticated?.();
          return;
        }

        // Se a API respondeu com erro de negócio (ex.: e-mail já existe), exibe o erro
        if (signupRes.status === 400 || signupRes.status === 409) {
          const errPayload = (await signupRes.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(errPayload.error || 'Erro ao criar conta.');
        }

        // Fallback direto para Supabase Auth caso /api/signup não esteja disponível
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              creci: creci.trim(),
              phone: phone.trim(),
            },
          },
        });

        if (signUpErr) {
          throw new Error(signUpErr.message);
        }

        if (data.session) {
          onAuthenticated?.();
        } else {
          // Tenta login imediato caso o projeto não exija confirmação
          const { error: loginAfterErr } =
            await supabase.auth.signInWithPassword({
              email: cleanEmail,
              password,
            });
          if (!loginAfterErr) {
            onAuthenticated?.();
          } else {
            throw new Error(
              'Conta criada, mas o Supabase está exigindo confirmação de e-mail. Desative "Confirm email" em Authentication → Providers → Email no Supabase ou configure SUPABASE_SERVICE_ROLE_KEY na Vercel.'
            );
          }
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Erro inesperado na autenticação.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative my-auto w-full max-w-md rounded-3xl app-surface p-6 shadow-2xl border-amber-500/20">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Voltar ao modo demonstração"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-xl app-pill text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-emerald-500 text-slate-950 shadow-lg shadow-amber-500/20">
            <Building2 className="h-5.5 w-5.5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              ImobiPrime
            </h1>
            <p className="text-xs text-slate-400">
              CRM, Carteira e Vitrine para Corretores
            </p>
          </div>
        </div>

        {/* Interception Reason */}
        {reason && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 flex items-start gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <p className="text-xs text-amber-200 leading-relaxed">{reason}</p>
          </div>
        )}

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-900/90 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            className={`rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
              mode === 'signup'
                ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Criar Conta Grátis
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`rounded-xl py-2 text-xs font-bold transition cursor-pointer ${
              mode === 'login'
                ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Já tenho conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Nome Profissional / Imobiliária
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex.: Ricardo Mendes"
                    className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    CRECI (opcional)
                  </label>
                  <div className="relative">
                    <Award className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={creci}
                      onChange={(e) => setCreci(e.target.value)}
                      placeholder="CRECI-SP 123456"
                      className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    WhatsApp
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              E-mail profissional
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="corretor@imobiliaria.com.br"
                className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Senha
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                className="w-full rounded-2xl border border-slate-700/80 bg-slate-900/90 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 flex items-center gap-2 text-xs text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                Inclui <strong>3 dias de teste gratuito</strong> + imóveis de exemplo prontos + vitrine pública exclusiva.
              </span>
            </div>
          )}

          {info && (
            <p className="rounded-2xl bg-sky-500/15 border border-sky-500/30 px-3 py-2 text-xs text-sky-300 leading-relaxed">
              {info}
            </p>
          )}

          {error && (
            <p className="rounded-2xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300 leading-relaxed">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 py-3 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {mode === 'signup' ? 'Criando sua conta...' : 'Entrando...'}
                </span>
              </>
            ) : (
              <span>
                {mode === 'signup'
                  ? 'Começar Teste Gratuito Agora'
                  : 'Entrar no Painel do Corretor'}
              </span>
            )}
          </button>
        </form>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-2xl app-pill py-2.5 text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Continuar explorando em Modo Demonstração</span>
          </button>
        )}

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          <span>Dados protegidos com isolamento Multi-Tenant (RLS)</span>
        </div>
      </div>
    </div>
  );
};
