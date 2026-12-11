import React, { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Building2,
  CalendarClock,
  Clock,
  ExternalLink,
  Home,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Shield,
  UserCircle2,
  Users,
} from 'lucide-react';
import { AdminView } from '../components/AdminView';
import { AuthEmailScreen } from '../components/AuthEmailScreen';
import { DashboardView } from '../components/DashboardView';
import { DemoModeBanner } from '../components/DemoModeBanner';
import { ImoveisView } from '../components/ImoveisView';
import { LeadsCrmView } from '../components/LeadsCrmView';
import { PaywallPixScreen } from '../components/PaywallPixScreen';
import { PerfilCorretorView } from '../components/PerfilCorretorView';
import { VisitasView } from '../components/VisitasView';
import { useRequireAuth } from '../hooks/useRequireAuth';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  DEMO_LEADS,
  DEMO_PROFILE,
  DEMO_PROPERTIES,
  DEMO_VISITS,
} from '../services/demoData';
import {
  createLead,
  createProperty,
  createVisit,
  deleteLead,
  deleteProperty,
  deleteVisit,
  ensureRealtorProfileAndSeed,
  fetchRealtorWorkspaceData,
  updateLead,
  updateProperty,
  updateRealtorProfile,
  updateVisit,
} from '../services/realtorService';
import {
  fetchUserAccessStatus,
  type AccessEvaluation,
} from '../services/subscriptionService';
import type {
  Lead,
  LeadInput,
  Profile,
  Property,
  PropertyInput,
  Visit,
  VisitInput,
} from '../types/database';

type TabKey = 'dashboard' | 'imoveis' | 'leads' | 'visitas' | 'perfil' | 'admin';

export const RealtorPanelPage: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);

  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [profile, setProfile] = useState<Profile>(DEMO_PROFILE);
  const [properties, setProperties] = useState<Property[]>(DEMO_PROPERTIES);
  const [leads, setLeads] = useState<Lead[]>(DEMO_LEADS);
  const [visits, setVisits] = useState<Visit[]>(DEMO_VISITS);

  const [access, setAccess] = useState<AccessEvaluation | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>(
    'signup'
  );
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [manualPaywallOpen, setManualPaywallOpen] = useState(false);

  const isAuthenticated = Boolean(session?.user);
  const isDemo = !isAuthenticated;

  const { checkAuthOrPrompt } = useRequireAuth({
    isAuthenticated,
    onRequireAuth: (reason) => {
      setAuthReason(reason || null);
      setAuthModalMode('signup');
      setAuthModalOpen(true);
    },
  });

  // Listen to Supabase Auth state
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!mounted) return;
      setSession(next ?? null);
      if (next) {
        setAuthModalOpen(false);
        setAuthReason(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load real workspace OR reset to Demo Data
  const loadAuthenticatedWorkspace = useCallback(async (activeSession: Session) => {
    setLoadingWorkspace(true);
    setWorkspaceError(null);
    try {
      const realtorProfile = await ensureRealtorProfileAndSeed(
        activeSession.user
      );
      const accessEval = await fetchUserAccessStatus(
        activeSession.user.id,
        activeSession.user.email
      );
      setProfile(realtorProfile);
      setAccess(accessEval);

      if (accessEval.hasAccess) {
        const ws = await fetchRealtorWorkspaceData(activeSession.user.id);
        setProperties(ws.properties);
        setLeads(ws.leads);
        setVisits(ws.visits);
      }
    } catch (err) {
      setWorkspaceError(
        err instanceof Error
          ? err.message
          : 'Erro ao carregar dados do corretor.'
      );
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!session) {
      setProfile(DEMO_PROFILE);
      setProperties(DEMO_PROPERTIES);
      setLeads(DEMO_LEADS);
      setVisits(DEMO_VISITS);
      setAccess(null);
      setManualPaywallOpen(false);
      if (activeTab === 'admin') setActiveTab('dashboard');
      return;
    }

    loadAuthenticatedWorkspace(session);
  }, [authReady, session, loadAuthenticatedWorkspace]);

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setManualPaywallOpen(false);
    setActiveTab('dashboard');
  };

  // CRUD Handlers (only called when authenticated)
  const handleCreateProperty = async (input: PropertyInput) => {
    if (!session?.user) return;
    const created = await createProperty(session.user.id, input);
    setProperties((prev) => [created, ...prev]);
  };

  const handleUpdateProperty = async (
    id: string,
    patch: Partial<PropertyInput>
  ) => {
    const updated = await updateProperty(id, patch);
    setProperties((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  const handleDeleteProperty = async (id: string) => {
    await deleteProperty(id);
    setProperties((prev) => prev.filter((p) => p.id !== id));
  };

  const handleCreateLead = async (input: LeadInput) => {
    if (!session?.user) return;
    const created = await createLead(session.user.id, input);
    setLeads((prev) => [created, ...prev]);
  };

  const handleUpdateLead = async (id: string, patch: Partial<LeadInput>) => {
    const updated = await updateLead(id, patch);
    setLeads((prev) => prev.map((l) => (l.id === id ? updated : l)));
  };

  const handleDeleteLead = async (id: string) => {
    await deleteLead(id);
    setLeads((prev) => prev.filter((l) => l.id !== id));
  };

  const handleCreateVisit = async (input: VisitInput) => {
    if (!session?.user) return;
    const created = await createVisit(session.user.id, input);
    setVisits((prev) => [...prev, created]);
  };

  const handleUpdateVisit = async (id: string, patch: Partial<VisitInput>) => {
    const updated = await updateVisit(id, patch);
    setVisits((prev) => prev.map((v) => (v.id === id ? updated : v)));
  };

  const handleDeleteVisit = async (id: string) => {
    await deleteVisit(id);
    setVisits((prev) => prev.filter((v) => v.id !== id));
  };

  const handleSaveProfile = async (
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
  ) => {
    if (!session?.user) return;
    const updated = await updateRealtorProfile(session.user.id, patch);
    setProfile(updated);
  };

  // Initial auth loading
  if (!authReady || (isAuthenticated && loadingWorkspace && !access)) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
        <p className="text-xs font-medium text-slate-400">
          Preparando seu painel ImobiPrime...
        </p>
      </div>
    );
  }

  // Paywall enforcement for expired / blocked users OR manual upgrade click
  if (
    session &&
    access &&
    (!access.hasAccess || (manualPaywallOpen && !access.isAdmin))
  ) {
    return (
      <PaywallPixScreen
        accessToken={session.access_token}
        userEmail={session.user.email || profile.email}
        subscription={access.subscription}
        canReturnToTrial={access.hasAccess}
        onReturnToTrial={() => setManualPaywallOpen(false)}
        onPaymentConfirmed={() => {
          setManualPaywallOpen(false);
          loadAuthenticatedWorkspace(session);
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  const navItems: {
    id: TabKey;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      shortLabel: 'Início',
      icon: LayoutDashboard,
    },
    {
      id: 'imoveis',
      label: 'Meus Imóveis',
      shortLabel: 'Imóveis',
      icon: Home,
    },
    {
      id: 'leads',
      label: 'Leads / CRM',
      shortLabel: 'Leads',
      icon: Users,
    },
    {
      id: 'visitas',
      label: 'Agenda de Visitas',
      shortLabel: 'Visitas',
      icon: CalendarClock,
    },
    {
      id: 'perfil',
      label: 'Meu Perfil',
      shortLabel: 'Perfil',
      icon: UserCircle2,
    },
    ...(access?.isAdmin
      ? [
          {
            id: 'admin' as TabKey,
            label: 'Super Admin',
            shortLabel: 'Admin',
            icon: Shield,
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-[100dvh] bg-[#070b14] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800/80 bg-[#0a101f]">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800/70">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-emerald-500 text-slate-950 shadow-lg shadow-amber-500/20">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold tracking-tight text-white">
              ImobiPrime
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {isDemo ? 'Modo Demonstração' : 'SaaS Imobiliário'}
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-amber-500/20 to-amber-500/5 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-white border border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-amber-400' : 'text-slate-500'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-800/70">
            <a
              href={`/imoveis/${profile.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-between rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition"
            >
              <span>Ver Vitrine Pública</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </nav>

        {/* Bottom Profile / Auth Footer */}
        <div className="p-3 border-t border-slate-800/70 space-y-2">
          {!isDemo && access && !access.isAdmin && (
            <button
              type="button"
              onClick={() => setManualPaywallOpen(true)}
              className="flex w-full items-center justify-between rounded-2xl bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 transition cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {access.status === 'trial'
                  ? `Teste: ${access.trialRemainingLabel}`
                  : `Ativo: ${access.trialRemainingLabel || '30d'}`}
              </span>
              <span className="underline">Pix</span>
            </button>
          )}

          {isDemo ? (
            <button
              type="button"
              onClick={() => {
                setAuthReason(null);
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400 transition cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>Entrar / Criar Conta</span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-2xl app-elevated px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">
                  {profile.full_name}
                </p>
                <p className="truncate text-[10px] text-slate-400">
                  {profile.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sair"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 transition cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col md:pl-64 min-w-0">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3 app-glass md:hidden safe-top">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-emerald-500 text-slate-950">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-white">
                ImobiPrime
              </p>
              <p className="truncate text-[10px] text-slate-400">
                {profile.agency_name || profile.full_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isDemo && access && !access.isAdmin && (
              <button
                type="button"
                onClick={() => setManualPaywallOpen(true)}
                className="rounded-xl bg-amber-500/15 border border-amber-500/30 px-2.5 py-1.5 text-[10px] font-bold text-amber-300"
              >
                {access.status === 'trial'
                  ? `Teste ${access.trialRemainingLabel}`
                  : 'Renovar Pix'}
              </button>
            )}

            {isDemo ? (
              <button
                type="button"
                onClick={() => {
                  setAuthReason(null);
                  setAuthModalMode('login');
                  setAuthModalOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-slate-950"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Entrar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sair"
                className="flex h-8 w-8 items-center justify-center rounded-xl app-pill text-slate-300 hover:text-rose-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Page Container */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 md:px-7 md:py-7 md:pb-10 space-y-5">
          {isDemo && (
            <DemoModeBanner
              onOpenAuth={() => {
                setAuthReason(null);
                setAuthModalMode('signup');
                setAuthModalOpen(true);
              }}
            />
          )}

          {workspaceError && (
            <div className="rounded-2xl bg-rose-500/15 border border-rose-500/30 px-4 py-3 text-xs text-rose-300">
              {workspaceError}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              profile={profile}
              properties={properties}
              leads={leads}
              visits={visits}
              isDemo={isDemo}
              onRequireAuth={checkAuthOrPrompt}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'imoveis' && (
            <ImoveisView
              profile={profile}
              properties={properties}
              userId={session?.user.id || null}
              onRequireAuth={checkAuthOrPrompt}
              onCreateProperty={handleCreateProperty}
              onUpdateProperty={handleUpdateProperty}
              onDeleteProperty={handleDeleteProperty}
            />
          )}

          {activeTab === 'leads' && (
            <LeadsCrmView
              profile={profile}
              leads={leads}
              properties={properties}
              onRequireAuth={checkAuthOrPrompt}
              onCreateLead={handleCreateLead}
              onUpdateLead={handleUpdateLead}
              onDeleteLead={handleDeleteLead}
            />
          )}

          {activeTab === 'visitas' && (
            <VisitasView
              profile={profile}
              visits={visits}
              properties={properties}
              leads={leads}
              onRequireAuth={checkAuthOrPrompt}
              onCreateVisit={handleCreateVisit}
              onUpdateVisit={handleUpdateVisit}
              onDeleteVisit={handleDeleteVisit}
            />
          )}

          {activeTab === 'perfil' && (
            <PerfilCorretorView
              profile={profile}
              access={access}
              userId={session?.user.id || null}
              isDemo={isDemo}
              onRequireAuth={checkAuthOrPrompt}
              onSaveProfile={handleSaveProfile}
              onOpenPaywall={() => setManualPaywallOpen(true)}
            />
          )}

          {activeTab === 'admin' && access?.isAdmin && session && (
            <AdminView accessToken={session.access_token} />
          )}
        </main>

        {/* Mobile Bottom Tab Bar */}
        <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-800/90 app-glass md:hidden safe-bottom">
          <div
            className="grid gap-1 px-2 py-1.5"
            style={{
              gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))`,
            }}
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 transition ${
                    active
                      ? 'text-amber-400 bg-amber-500/10'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span className="text-[10px] font-bold truncate max-w-full">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Auth Modal Overlay */}
      {authModalOpen && (
        <AuthEmailScreen
          initialMode={authModalMode}
          reason={authReason}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={() => setAuthModalOpen(false)}
        />
      )}
    </div>
  );
};
