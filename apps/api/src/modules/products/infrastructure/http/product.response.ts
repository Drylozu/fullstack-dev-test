import { ApiProperty } from '@nestjs/swagger';
import { Product } from '../../domain/product';

export class ProductResponse {
  @ApiProperty({ format: 'uuid', example: 'e631d6e4-920c-4291-a7dd-4ba83b84e6e4' })
  readonly id: string;

  @ApiProperty({ example: 'Portátil ultraligero 14" Intel Core Ultra 7' })
  readonly name: string;

  @ApiProperty()
  readonly description: string;

  @ApiProperty({ example: '/images/products/portatil-ultraligero-14.webp' })
  readonly imageUrl: string;

  @ApiProperty({ description: 'Price in cents of the currency', example: 329_990_000 })
  readonly priceInCents: number;

  @ApiProperty({ enum: ['COP'], example: 'COP' })
  readonly currency: 'COP';

  constructor(product: Product) {
    this.id = product.id;
    this.name = product.name;
    this.description = product.description;
    this.imageUrl = product.imageUrl;
    this.priceInCents = product.priceInCents;
    this.currency = product.currency;
  }
}
