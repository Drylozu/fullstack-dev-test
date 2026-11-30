import { screen, within } from '@testing-library/react';
import { http } from 'msw';
import { headphones, laptop, productFixtures } from '../../../test/fixtures';
import { productsUrl, serverError } from '../../../test/handlers';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';

describe('ProductListPage', () => {
  it('shows the store header and the page title', async () => {
    renderApp('/');

    const banner = screen.getByRole('banner');
    expect(within(banner).getByText('Orby')).toBeInTheDocument();
    expect(within(banner).getByText('Tienda online')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Productos' })).toBeInTheDocument();
    await screen.findByRole('list');
  });

  it('shows a skeleton while the products load and then the grid', async () => {
    renderApp('/');

    expect(screen.getByRole('status', { name: 'Cargando productos' })).toBeInTheDocument();

    const grid = await screen.findByRole('list');
    expect(within(grid).getAllByRole('listitem')).toHaveLength(productFixtures.length);
    expect(screen.queryByRole('status', { name: 'Cargando productos' })).not.toBeInTheDocument();
  });

  it('renders each product with its name, price and 400 px image', async () => {
    renderApp('/');

    const card = await screen.findByRole('link', { name: new RegExp(laptop.name) });
    expect(within(card).getByRole('heading', { name: laptop.name })).toBeInTheDocument();
    expect(within(card).getByText(/3\.299\.900/)).toBeInTheDocument();

    const image = within(card).getByRole('img', { name: laptop.name });
    expect(image).toHaveAttribute('src', '/images/products/portatil-ultraligero-14-400.webp');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('width', '400');
    expect(image).toHaveAttribute('height', '400');
  });

  it('does not request the stock', async () => {
    const requestedUrls: string[] = [];
    server.events.on('request:start', ({ request }) => requestedUrls.push(request.url));
    renderApp('/');

    await screen.findByRole('list');

    expect(requestedUrls).toEqual([productsUrl]);
    server.events.removeAllListeners();
  });

  it('shows an error with a retry button that loads the products again', async () => {
    server.use(http.get(productsUrl, serverError, { once: true }));
    const { user } = renderApp('/');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'No pudimos cargar los productos. Revisa tu conexión y vuelve a intentarlo.',
    );

    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('list')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('opens the product detail page when a card is clicked', async () => {
    const { user } = renderApp('/');

    await user.click(await screen.findByRole('link', { name: new RegExp(headphones.name) }));

    expect(
      await screen.findByRole('heading', { level: 1, name: headphones.name }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a productos' })).toBeInTheDocument();
  });
});
