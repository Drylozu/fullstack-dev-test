import { Product } from '../modules/products/domain/product';

type SeedProduct = Product & { availableUnits: number };

export const seedProducts: readonly SeedProduct[] = [
  {
    id: 'e631d6e4-920c-4291-a7dd-4ba83b84e6e4',
    name: 'Portátil ultraligero 14" Intel Core Ultra 7',
    description:
      'Pantalla IPS de 14" Full HD, procesador Intel Core Ultra 7, 16 GB de RAM y SSD de 512 GB. Pesa 1,3 kg y la batería dura hasta 10 horas.',
    imageUrl: '/images/products/portatil-ultraligero-14.webp',
    priceInCents: 329_990_000,
    currency: 'COP',
    availableUnits: 12,
  },
  {
    id: '19b7a734-6d30-4b7a-98de-6bb19ea60840',
    name: 'Audífonos inalámbricos con cancelación de ruido',
    description:
      'Audífonos over-ear Bluetooth 5.3 con cancelación activa de ruido, 30 horas de batería y carga rápida por USB-C.',
    imageUrl: '/images/products/audifonos-cancelacion-ruido.webp',
    priceInCents: 89_990_000,
    currency: 'COP',
    availableUnits: 0,
  },
  {
    id: '4557ed2e-106d-4755-b46f-5903a2e77bff',
    name: 'Monitor 27" QHD 165 Hz',
    description:
      'Monitor IPS de 27" con resolución 2560 x 1440, 165 Hz, 1 ms de respuesta y entradas HDMI 2.0 y DisplayPort 1.4.',
    imageUrl: '/images/products/monitor-27-qhd.webp',
    priceInCents: 124_990_000,
    currency: 'COP',
    availableUnits: 1,
  },
  {
    id: '4290ed47-71b0-4904-9550-c4e38b5e49ba',
    name: 'Teclado mecánico inalámbrico TKL',
    description:
      'Teclado mecánico en formato TKL (sin pad numérico) con switches lineales, conexión Bluetooth, 2,4 GHz o cable, y retroiluminación RGB.',
    imageUrl: '/images/products/teclado-mecanico-75.webp',
    priceInCents: 38_990_000,
    currency: 'COP',
    availableUnits: 25,
  },
];
