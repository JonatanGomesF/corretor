import { useCallback } from 'react';

interface UseRequireAuthOptions {
  isAuthenticated: boolean;
  onRequireAuth: (reason?: string) => void;
}

/**
 * Intercepta ações de criação, edição, exclusão, upload, alteração de status
 * ou cópia de links reais quando o visitante está navegando em Modo Demonstração.
 */
export function useRequireAuth({
  isAuthenticated,
  onRequireAuth,
}: UseRequireAuthOptions) {
  const requireAuth = useCallback(
    <TArgs extends unknown[]>(
      action: (...args: TArgs) => void | Promise<void>,
      reason?: string
    ) => {
      return (...args: TArgs) => {
        if (!isAuthenticated) {
          onRequireAuth(
            reason ||
              'Crie sua conta gratuita para salvar dados reais, gerenciar sua carteira e ativar sua vitrine pública.'
          );
          return;
        }
        return action(...args);
      };
    },
    [isAuthenticated, onRequireAuth]
  );

  const checkAuthOrPrompt = useCallback(
    (reason?: string): boolean => {
      if (!isAuthenticated) {
        onRequireAuth(
          reason ||
            'Crie sua conta gratuita para executar esta ação na sua carteira de imóveis.'
        );
        return false;
      }
      return true;
    },
    [isAuthenticated, onRequireAuth]
  );

  return { requireAuth, checkAuthOrPrompt };
}
