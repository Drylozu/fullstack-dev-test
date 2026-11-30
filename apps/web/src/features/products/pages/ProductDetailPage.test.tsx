import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { headphones, keyboard, laptop, missingProductId, monitor } from '../../../test/fixtures';
import { productUrl, serverError, stockUrl } from '../../../test/handlers';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';

const payButtonName = 'Pagar con tarjeta de crédito';

describe('ProductDetailPage', () => {
  it('shows the product with its large image, price, stock and description', async () => {
    renderApp(`/products/${laptop.id}`);

    expect(screen.getByRole('status', { name: 'Cargando producto' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: laptop.name })).toBeInTheDocument();
    expect(screen.getByText(/3\.299\.900/)).toBeInTheDocument();
    expect(screen.getByText(laptop.description)).toBeInTheDocument();
    expect(await screen.findByText('12 disponibles')).toBeInTheDocument();

    const image = screen.getByRole('img', { name: laptop.name });
    expect(image).toHaveAttribute('src', laptop.imageUrl);
    expect(image).toHaveAttribute(
      'srcset',
      '/images/products/portatil-ultraligero-14-400.webp 400w, /images/products/portatil-ultraligero-14.webp 800w',
    );
    expect(image).toHaveAttribute('fetchpriority', 'high');
    expect(image).not.toHaveAttribute('loading');
  });

  it('keeps the pay button disabled without help text while the stock loads', async () => {
    let releaseStock = () => {};
    const stockReleased = new Promise<void>((resolve) => (releaseStock = resolve));
    server.use(
      http.get(stockUrl, async () => {
        await stockReleased;
        return HttpResponse.json({ productId: keyboard.id, availableUnits: 25 });
      }),
    );
    renderApp(`/products/${keyboard.id}`);

    const payButton = await screen.findByRole('button', { name: payButtonName });
    expect(payButton).toBeDisabled();
    expect(payButton).not.toHaveAttribute('aria-describedby');

    releaseStock();
    expect(await screen.findByText('25 disponibles')).toBeInTheDocument();
  });

  it('enables the pay button when there is stock', async () => {
    const { user } = renderApp(`/products/${keyboard.id}`);

    expect(await screen.findByText('25 disponibles')).toBeInTheDocument();
    const payButton = screen.getByRole('button', { name: payButtonName });
    expect(payButton).toBeEnabled();
    expect(payButton).not.toHaveAttribute('aria-describedby');
    await user.click(payButton);
  });

  it('shows "1 disponible" and the last unit badge when one unit is left', async () => {
    renderApp(`/products/${monitor.id}`);

    expect(await screen.findByText('1 disponible')).toBeInTheDocument();
    expect(screen.getByText('Queda 1 unidad')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: payButtonName })).toBeEnabled();
  });

  it('disables the pay button and explains why when the product is sold out', async () => {
    renderApp(`/products/${headphones.id}`);

    expect(await screen.findByText('Agotado')).toBeInTheDocument();
    const payButton = screen.getByRole('button', { name: payButtonName });
    expect(payButton).toBeDisabled();
    expect(payButton).toHaveAccessibleDescription('Este producto está agotado por ahora.');
  });

  it('disables the pay button and explains why when the stock request fails', async () => {
    server.use(http.get(stockUrl, serverError));
    renderApp(`/products/${laptop.id}`);

    expect(
      await screen.findByText('No pudimos consultar las unidades disponibles.'),
    ).toBeInTheDocument();
    const payButton = screen.getByRole('button', { name: payButtonName });
    expect(payButton).toBeDisabled();
    expect(payButton).toHaveAccessibleDescription(
      'No podemos confirmar si hay unidades. Recarga la página para intentarlo de nuevo.',
    );
  });

  it('shows the not found page when the product does not exist', async () => {
    const { user } = renderApp(`/products/${missingProductId}`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos este producto' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Puede que ya no esté disponible.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: payButtonName })).not.toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Ver todos los productos' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Productos' })).toBeInTheDocument();
  });

  it('shows the not found page when the id is not a valid product id', async () => {
    renderApp('/products/not-a-uuid');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos este producto' }),
    ).toBeInTheDocument();
  });

  it('shows an error with a retry button when the product request fails', async () => {
    server.use(http.get(productUrl, serverError, { once: true }));
    const { user } = renderApp(`/products/${laptop.id}`);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'No pudimos cargar el producto. Revisa tu conexión y vuelve a intentarlo.',
    );

    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { level: 1, name: laptop.name })).toBeInTheDocument();
  });

  it('goes back to the product list', async () => {
    const { user } = renderApp(`/products/${laptop.id}`);

    await user.click(screen.getByRole('link', { name: 'Volver a productos' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Productos' })).toBeInTheDocument();
  });
});
