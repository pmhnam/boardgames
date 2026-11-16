import { ErrorCodes, type AuthSessionDto, type GuestLoginRequest } from '@bgp/shared-types';
import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiRequestError, api } from '../../shared/api/http';
import { BrandMark } from '../../shared/components/BrandMark';
import { GamePieces } from '../../shared/components/GamePieces';
import { errorText } from '../../shared/i18n/errors';
import { useT } from '../../shared/i18n/useT';
import { useAuthStore } from './auth.store';

export function GuestLoginForm() {
  const t = useT();
  const [displayName, setDisplayName] = useState('');
  const setSession = useAuthStore((state) => state.setSession);

  const login = useMutation({
    mutationFn: (body: GuestLoginRequest) => api<AuthSessionDto>('POST', '/auth/guest', body),
    onSuccess: setSession,
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (displayName.trim()) login.mutate({ displayName: displayName.trim() });
  };
  // The name is an administrator's: it opens with a password, on its own page.
  const needsPassword =
    login.error instanceof ApiRequestError && login.error.code === ErrorCodes.PasswordRequired;

  return (
    <div className="login-page">
      <form className="card login" onSubmit={submit}>
        <span className="login-mark">
          <BrandMark />
        </span>
        <h1>{t('login.title')}</h1>
        <p className="muted login-intro">{t('login.intro')}</p>
        <label htmlFor="display-name">{t('login.displayName')}</label>
        <input
          id="display-name"
          value={displayName}
          maxLength={32}
          placeholder={t('login.placeholder')}
          autoComplete="username"
          autoFocus
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <button type="submit" disabled={!displayName.trim() || login.isPending}>
          {t('login.submit')}
        </button>
        {login.isError && (
          <p className="error" role="alert">
            {errorText(t, login.error)}
          </p>
        )}
        {needsPassword && <Link to="/admin/login">{t('login.adminLink')}</Link>}
      </form>
      <div className="login-art">
        <GamePieces />
      </div>
    </div>
  );
}
