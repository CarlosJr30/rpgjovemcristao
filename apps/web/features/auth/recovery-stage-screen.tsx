'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { FormEventHandler } from 'react';
import styles from './registration-screen.module.css';

const art = '/assets/journey/home-entry';
const OTP_DIGITS = 6;

type RecoveryStage = 'link' | 'verify' | 'password' | 'complete';

export function RecoveryStageScreen({
  stage,
  busy,
  error,
  message,
  token,
  onTokenChange,
  onTokenPaste,
  onTokenFocus,
  onTokenBlur,
  otpFocused,
  password,
  onPasswordChange,
  showPassword,
  onTogglePassword,
  passwordConfirmation,
  onPasswordConfirmationChange,
  showPasswordConfirmation,
  onTogglePasswordConfirmation,
  onSubmit,
  onBack,
  onResend,
}: {
  stage: RecoveryStage;
  busy: boolean;
  error: string;
  message: string;
  token: string;
  onTokenChange: (value: string) => void;
  onTokenPaste: (value: string) => void;
  onTokenFocus: () => void;
  onTokenBlur: () => void;
  otpFocused: boolean;
  password: string;
  onPasswordChange: (value: string) => void;
  showPassword: boolean;
  onTogglePassword: () => void;
  passwordConfirmation: string;
  onPasswordConfirmationChange: (value: string) => void;
  showPasswordConfirmation: boolean;
  onTogglePasswordConfirmation: () => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onBack: () => void;
  onResend: () => void;
}) {
  const verifying = stage === 'verify';
  const waitingForLink = stage === 'link';
  const complete = stage === 'complete';
  const title = waitingForLink
    ? 'Confira seu E-mail'
    : verifying
      ? 'Confirmar Código'
      : complete
        ? 'Senha Atualizada'
        : 'Nova Senha';
  const subtitle = waitingForLink
    ? 'Abra o link de recuperação enviado para seu e-mail.'
    : verifying
      ? 'Digite o código enviado para seu e-mail.'
      : complete
        ? 'Sua senha foi alterada com segurança.'
        : 'Crie uma nova senha para sua conta.';

  return (
    <main className={`${styles.page} ${styles.verificationPage}`}>
      <div className={styles.scenery} aria-hidden="true">
        <Image src={`${art}/cenario.png`} alt="" fill sizes="100vw" priority />
      </div>
      <Link
        className={styles.logo}
        href="/"
        aria-label="RPG Jovem Cristão, início"
      >
        <Image
          src={`${art}/logotipo.png`}
          alt="RPG Jovem Cristão"
          width={1536}
          height={1024}
          priority
        />
      </Link>
      <div className={styles.travelers} aria-hidden="true">
        <Image
          className={styles.blue}
          src={`${art}/viajante-azul.png`}
          alt=""
          width={1024}
          height={1536}
          priority
        />
        <Image
          className={styles.red}
          src={`${art}/viajante-vermelha.png`}
          alt=""
          width={1024}
          height={1536}
          priority
        />
      </div>
      <section
        className={`${styles.parchment} ${styles.registrationPanel} ${styles.verificationPanel} ${styles.recoveryStagePanel}`}
        aria-labelledby="recovery-stage-title"
      >
        <span
          className={`${styles.corner} ${styles.cornerTopLeft}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.corner} ${styles.cornerTopRight}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.corner} ${styles.cornerBottomLeft}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.corner} ${styles.cornerBottomRight}`}
          aria-hidden="true"
        />
        <div className={styles.titlePlate}>
          <span className={styles.titleIcon} aria-hidden="true">
            {verifying ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="8" cy="15" r="4" />
                <path d="m10.8 12.2 8.7-8.7 2 2-2 2 1.5 1.5-2 2-1.5-1.5-4.1 4.1" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="10" width="16" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2" />
              </svg>
            )}
          </span>
          <h1 id="recovery-stage-title">{title}</h1>
        </div>
        <p className={styles.subtitle}>{subtitle}</p>
        {complete ? (
          <>
            <p className={styles.info} role="status">
              Entre novamente com sua nova senha.
            </p>
            <Link
              className={`${styles.login} ${styles.recoveryStageLogin}`}
              href="/auth"
            >
              Voltar ao login
            </Link>
          </>
        ) : waitingForLink ? (
          <>
            <p className={styles.info} role="status">
              Se o endereço puder receber instruções, enviaremos um link. Abra-o
              nesta janela para escolher uma nova senha.
            </p>
            {message && (
              <p className={styles.notice} role="status">
                {message}
              </p>
            )}
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            <button
              className={styles.submit}
              type="button"
              onClick={onResend}
              disabled={busy}
            >
              {busy ? 'Enviando…' : 'Enviar Link Novamente'}
            </button>
            <button
              className={styles.back}
              type="button"
              onClick={onBack}
              disabled={busy}
            >
              Voltar
            </button>
          </>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            {verifying ? (
              <>
                <p className={styles.otpInfo}>
                  Insira o código de recuperação para continuar.
                </p>
                <label htmlFor="recovery-stage-otp">
                  Código de recuperação
                </label>
                <div
                  className={styles.otpControl}
                  data-invalid={Boolean(error)}
                >
                  <div className={styles.otpSlots} aria-hidden="true">
                    {Array.from({ length: OTP_DIGITS }, (_, index) => (
                      <span
                        className={styles.otpSlot}
                        data-filled={Boolean(token[index])}
                        data-active={
                          otpFocused &&
                          index === Math.min(token.length, OTP_DIGITS - 1)
                        }
                        key={index}
                      >
                        {token[index] ?? ''}
                      </span>
                    ))}
                  </div>
                  <input
                    id="recovery-stage-otp"
                    name="token"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={20}
                    value={token}
                    aria-describedby={
                      error
                        ? 'recovery-stage-otp-help recovery-stage-otp-error'
                        : 'recovery-stage-otp-help'
                    }
                    aria-invalid={Boolean(error)}
                    onFocus={onTokenFocus}
                    onBlur={onTokenBlur}
                    onPaste={(event) => {
                      event.preventDefault();
                      onTokenPaste(event.clipboardData.getData('text'));
                    }}
                    onChange={(event) => onTokenChange(event.target.value)}
                    required
                  />
                </div>
                <p className={styles.otpHelp} id="recovery-stage-otp-help">
                  O código possui validade limitada.
                </p>
              </>
            ) : (
              <>
                <RecoveryPasswordField
                  id="recovery-stage-password"
                  label="Nova senha"
                  value={password}
                  shown={showPassword}
                  onChange={onPasswordChange}
                  onToggle={onTogglePassword}
                />
                <RecoveryPasswordField
                  id="recovery-stage-password-confirm"
                  label="Confirmar nova senha"
                  value={passwordConfirmation}
                  shown={showPasswordConfirmation}
                  onChange={onPasswordConfirmationChange}
                  onToggle={onTogglePasswordConfirmation}
                />
                <p className={styles.info}>
                  Use uma senha com pelo menos 8 caracteres.
                </p>
              </>
            )}
            {error && (
              <p
                className={styles.error}
                id={verifying ? 'recovery-stage-otp-error' : undefined}
                role="alert"
              >
                {error}
              </p>
            )}
            {message && (
              <p className={styles.notice} role="status">
                {message}
              </p>
            )}
            <button className={styles.submit} type="submit" disabled={busy}>
              {busy ? (
                <span className={styles.loadingMark} aria-hidden="true" />
              ) : verifying ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m5 12 4.5 4.5L19 7" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              )}
              {busy
                ? verifying
                  ? 'Verificando código…'
                  : 'Salvando senha…'
                : verifying
                  ? 'Confirmar Código'
                  : 'Salvar Nova Senha'}
            </button>
          </form>
        )}
        {!complete && (
          <div className={styles.recoveryStageLinks}>
            {verifying && (
              <>
                <button
                  className={`${styles.login} ${styles.otpLink}`}
                  type="button"
                  onClick={onResend}
                  disabled={busy}
                >
                  Reenviar código
                </button>
                <button
                  className={styles.back}
                  type="button"
                  onClick={onBack}
                  disabled={busy}
                >
                  Voltar
                </button>
              </>
            )}
            {!verifying && (
              <Link
                className={`${styles.login} ${styles.recoveryStageLogin}`}
                href="/auth"
              >
                Voltar ao login
              </Link>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

function RecoveryPasswordField({
  id,
  label,
  value,
  shown,
  onChange,
  onToggle,
}: {
  id: string;
  label: string;
  value: string;
  shown: boolean;
  onChange: (value: string) => void;
  onToggle: () => void;
}) {
  const visibilityTarget =
    label === 'Nova senha' ? 'senha' : 'confirmação da senha';
  return (
    <div className={styles.field}>
      <label htmlFor={id}>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2" />
        </svg>
        {label}
      </label>
      <span className={styles.inputShell}>
        <input
          id={id}
          type={shown ? 'text' : 'password'}
          name={label === 'Nova senha' ? 'password' : 'confirm'}
          autoComplete="new-password"
          minLength={8}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
        />
        <button
          className={styles.visibility}
          type="button"
          aria-label={`${shown ? 'Ocultar' : 'Mostrar'} ${visibilityTarget}`}
          aria-pressed={shown}
          onClick={onToggle}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {shown ? (
              <>
                <path d="M3 3 21 21" />
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.3 0 9 4.6 10 7-.4 1-1.2 2.2-2.4 3.3M6.2 6.2C3.8 7.7 2.4 10 2 12c1 2.4 4.7 7 10 7a10 10 0 0 0 3.1-.5" />
              </>
            ) : (
              <>
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </>
            )}
          </svg>
        </button>
      </span>
    </div>
  );
}
