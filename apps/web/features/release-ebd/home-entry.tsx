import Image from 'next/image';
import Link from 'next/link';
import styles from './home-entry.module.css';

const art = '/assets/journey/home-entry';
const travelerSizes =
  '(max-width: 52rem) min(73vw, 37svh, 26rem), (max-aspect-ratio: 1/1) min(73vw, 37svh, 26rem), min(36vw, 62svh)';
const markSizes =
  '(max-width: 52rem) min(90vw, 44svh, 30rem), (max-aspect-ratio: 1/1) min(90vw, 44svh, 30rem), min(49vw, 80svh)';

export function HomeEntry() {
  return (
    <main className={styles.entry} aria-labelledby="home-title">
      <div className={styles.scenery} aria-hidden="true">
        <Image
          src={art + '/cenario.png'}
          alt=""
          fill
          sizes="(min-aspect-ratio: 16/9) 100vw, 178svh"
          fetchPriority="high"
          loading="eager"
        />
      </div>
      <h1 className={styles.mark} id="home-title">
        <Image
          src={art + '/logotipo.png'}
          alt="RPG Jovem Cristão"
          width={1536}
          height={1024}
          sizes={markSizes}
          loading="eager"
        />
      </h1>
      <div className={styles.travelers} aria-hidden="true">
        <Image
          className={styles.blueTraveler}
          src={art + '/viajante-azul.png'}
          alt=""
          width={1024}
          height={1536}
          sizes={travelerSizes}
          loading="eager"
        />
        <Image
          className={styles.redTraveler}
          src={art + '/viajante-vermelha.png'}
          alt=""
          width={1024}
          height={1536}
          sizes={travelerSizes}
          loading="eager"
        />
      </div>
      <nav className={styles.actions} aria-label="Acesso ao RPG">
        <Link className={styles.register} href="/auth?mode=register">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
            <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.2 0-7 2.3-7 5.3V21h12v-2.7c0-1.4.5-2.7 1.4-3.7A10 10 0 0 0 9 13Z" />
            <path
              d="M19 12v8m-4-4h8"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </svg>
          Criar Conta
          <span className={styles.gem} aria-hidden="true" />
        </Link>
        <Link className={styles.login} href="/auth">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10 5V3h10v18H10v-2M2 12h12m-5-5 5 5-5 5" />
          </svg>
          Entrar
          <span className={styles.gem} aria-hidden="true" />
        </Link>
      </nav>
    </main>
  );
}
