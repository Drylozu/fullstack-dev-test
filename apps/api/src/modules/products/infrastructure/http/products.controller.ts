import {
  Controller,
  Get,
  HttpException,
  NotFoundException,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../../shared/http/api-error';
import { GetProductUseCase } from '../../application/get-product.use-case';
import { ListProductsUseCase } from '../../application/list-products.use-case';
import { Err } from '../../../../shared/result';
import { ProductResponse } from './product.response';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly listProducts: ListProductsUseCase,
    private readonly getProduct: GetProductUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ type: ProductResponse, isArray: true })
  async list(): Promise<ProductResponse[]> {
    const result = await this.listProducts.execute();
    if (!result.ok) {
      throw toHttpException(result.error);
    }

    return result.value.map((product) => new ProductResponse(product));
  }

  @Get(':id')
  @ApiOkResponse({ type: ProductResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse, description: 'The id is not a UUID' })
  @ApiNotFoundResponse({ type: ApiErrorResponse, description: 'No product has this id' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<ProductResponse> {
    const result = await this.getProduct.execute(id);
    if (!result.ok) {
      throw toHttpException(result.error);
    }

    return new ProductResponse(result.value);
  }
}

// Derived from the use cases, so a new error type they return reaches the switch below.
type ProductsError = ErrorOf<
  Awaited<ReturnType<(ListProductsUseCase | GetProductUseCase)['execute']>>
>;

type ErrorOf<Outcome> = Outcome extends Err<infer Error> ? Error : never;

function toHttpException(error: ProductsError): HttpException {
  switch (error.type) {
    case 'PRODUCT_NOT_FOUND':
      return new NotFoundException({
        code: error.type,
        message: `Product ${error.productId} not found`,
      });
    default: {
      // Fails to compile when an error type has no case above.
      const unhandledType: never = error.type;
      throw new Error(`Unhandled product error: ${String(unhandledType)}`);
    }
  }
}
