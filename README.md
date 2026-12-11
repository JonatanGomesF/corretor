# ImobiPrime — SaaS Multi-Tenant para Corretores de Imóveis e Imobiliárias

Aplicação Web SaaS completa construída em **React + TypeScript + Vite + Tailwind CSS**, integrada ao **Supabase** (Auth, PostgreSQL com RLS e Storage) e **Mercado Pago Pix (30 dias)**.

## Funcionalidades Principais

1. **Modo Demonstração sem Login Inicial (`/`)**
   - Visitantes entram diretamente no painel completo populado com imóveis, leads e visitas fictícias (`src/services/demoData.ts`).
   - Interceptação de ações via `useRequireAuth`: qualquer tentativa de criar, editar, excluir, subir foto, alterar status ou copiar link real abre a tela `AuthEmailScreen.tsx`.
   - Pós-cadastro: criação automática de perfil, período de teste gratuito (`trial` de 3 dias) e seed inicial de exemplos no Supabase.

2. **Painel Multi-Tenant do Corretor**
   - `DashboardView.tsx`: Cards de Imóveis Disponíveis, Leads Novos, Visitas da Semana, Valor em Carteira (VGV) e atalhos para a Vitrine Pública.
   - `ImoveisView.tsx`: Gestão completa da carteira com upload múltiplo via Supabase Storage (com fallback para URLs), opção de ocultar endereço exato, switch "Publicar na Vitrine", cópia de link direto e compartilhamento no WhatsApp.
   - `LeadsCrmView.tsx`: Funil Kanban e Lista (`Novo Lead`, `Em Atendimento`, `Visita Agendada`, `Proposta`, `Fechado`, `Perdido`) com vínculo ao imóvel e contato rápido no WhatsApp.
   - `VisitasView.tsx`: Agenda de visitas com status (`Agendada`, `Realizada`, `Cancelada`) e botão de envio de confirmação/endereço no WhatsApp.
   - `PerfilCorretorView.tsx`: Nome profissional, imobiliária, CRECI, WhatsApp, foto/logo, biografia e personalização do `slug` (`/imoveis/:slug`).

3. **Vitrine Pública do Corretor (Sem Login)**
   - `/imoveis/:slug`: Mini-site responsivo com filtros de finalidade (Comprar/Alugar), tipo, bairro e faixa de preço.
   - `/imoveis/:slug/:imovelId`: Galeria de fotos, especificações completas, botão **"Tenho Interesse / Agendar Visita"** (salva automaticamente em `leads` e `visits` no Supabase) e botão **"Chamar no WhatsApp"**.

4. **Assinatura SaaS, Trial, Pix 30 Dias e Painel Super Admin**
   - `subscriptionService.ts`, `PaywallPixScreen.tsx` e `AdminView.tsx` + funções serverless em `/api/*` (`create-pix.ts`, `check-pix.ts`, `admin-subscriptions.ts`).

## Configuração Rápida

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env` e preencha suas credenciais do Supabase e Mercado Pago.
3. Execute o script `supabase_schema.sql` no **SQL Editor** do Supabase (cria tabelas, RLS, triggers, RPC de agendamento público e buckets de Storage `property-images` e `avatars`).
4. Inicie em desenvolvimento:
   ```bash
   npm run dev
   ```
