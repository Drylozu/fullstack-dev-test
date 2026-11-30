import mastercardLogo from '../../assets/mastercard.svg';
import visaLogo from '../../assets/visa.svg';
import type { CardBrand } from '../../domain/card';
import styles from './MaskedCard.module.css';

const BRAND_LOGOS: Record<Exclude<CardBrand, 'unknown'>, { src: string; name: string }> = {
  visa: { src: visaLogo, name: 'Visa' },
  mastercard: { src: mastercardLogo, name: 'Mastercard' },
};

type CardBrandLogoProps = {
  brand: CardBrand;
  className?: string;
};

export function CardBrandLogo({ brand, className }: CardBrandLogoProps) {
  if (brand === 'unknown') return null;
  const logo = BRAND_LOGOS[brand];
  return <img src={logo.src} alt={logo.name} className={className} />;
}

type MaskedCardProps = {
  brand: CardBrand;
  lastFour: string;
};

export function MaskedCard({ brand, lastFour }: MaskedCardProps) {
  return (
    <span className={styles.maskedCard}>
      <CardBrandLogo brand={brand} className={styles.logo} />
      <span>{`•••• ${lastFour}`}</span>
    </span>
  );
}
