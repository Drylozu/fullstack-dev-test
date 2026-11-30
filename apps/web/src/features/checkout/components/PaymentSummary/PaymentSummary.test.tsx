import { act, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import {
  acceptanceContractsFixture,
  aTransaction,
  cardTokenFixture,
  headphones,
  keyboard,
} from '../../../../test/fixtures';
import {
  apiError,
  quoteUrl,
  serverError,
  stockUrl,
  transactionsUrl,
} from '../../../../test/handlers';
import { renderApp } from '../../../../test/renderApp';
import { server } from '../../../../test/server';
import type { Product } from '../../../products/api/types';
import {
  checkoutStarted,
  paymentDetailsSubmitted,
  type PaymentDetails,
} from '../../state/checkoutSlice';

const payButtonName = 'Pagar con tarjeta de crédito';
const keyboardPayButton = /^Pagar \$\s402\.900$/;

const delivery = {
  fullName: 'Ana Pérez',
  email: 'ana@example.com',
  phone: '3001234567',
  address: 'Calle 10 # 5-20',
  city: 'Medellín',
  department: 'Antioquia',
};

const paymentDetails: PaymentDetails = {
  delivery,
  installments: 12,
  card: { brand: 'visa', lastFour: '4242' },
  paymentSession: {
    cardToken: cardTokenFixture,
    termsToken: acceptanceContractsFixture.termsToken,
    personalDataToken: acceptanceContractsFixture.personalDataToken,
  },
};

function holdUntilReleased() {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  return { release, released };
}

async function renderSummary(product: Product = keyboard, availableUnitsText = '25 disponibles') {
  const app = renderApp(`/products/${product.id}`);
  await screen.findByText(availableUnitsText);
  act(() => {
    app.store.dispatch(checkoutStarted(product.id));
    app.store.dispatch(paymentDetailsSubmitted(paymentDetails));
  });
  return app;
}

async function openSummary() {
  const app = await renderSummary();
  const dialog = await screen.findByRole('dialog', { name: 'Resumen del pago' });
  return { ...app, dialog };
}

function breakdownRow(dialog: HTMLElement, label: string) {
  return within(dialog).getByText(label).closest('div');
}

describe('PaymentSummary', () => {
  it('shows the product, the card, the delivery and the quote from the API', async () => {
    const { dialog } = await openSummary();

    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByText(keyboard.name)).toBeInTheDocument();
    expect(within(dialog).getByText('1 unidad')).toBeInTheDocument();
    expect(dialog.querySelector('img[src$="-400.webp"]')).toHaveAttribute(
      'src',
      '/images/products/teclado-mecanico-75-400.webp',
    );
    expect(within(dialog).getByRole('img', { name: 'Visa' })).toBeInTheDocument();
    expect(within(dialog).getByText('•••• 4242')).toBeInTheDocument();
    expect(within(dialog).getByText('12 cuotas')).toBeInTheDocument();

    const deliverySection = within(dialog).getByRole('region', { name: 'Entregar a' });
    expect(deliverySection).toHaveTextContent('Ana Pérez');
    expect(deliverySection).toHaveTextContent('Calle 10 # 5-20');
    expect(deliverySection).toHaveTextContent('Medellín, Antioquia');

    expect(await within(dialog).findByText('Total')).toBeInTheDocument();
    expect(breakdownRow(dialog, 'Producto')).toHaveTextContent(/389\.900/);
    expect(breakdownRow(dialog, 'Tarifa base')).toHaveTextContent(/3\.000/);
    expect(breakdownRow(dialog, 'Envío')).toHaveTextContent(/10\.000/);
    expect(breakdownRow(dialog, 'Total')).toHaveTextContent(/402\.900/);
    expect(within(dialog).getByRole('button', { name: keyboardPayButton })).toBeEnabled();
  });

  it('shows a skeleton and keeps the pay button disabled while the quote loads', async () => {
    const quote = holdUntilReleased();
    server.use(
      http.get(quoteUrl, async () => {
        await quote.released;
        return serverError();
      }),
    );
    const { dialog } = await openSummary();

    expect(within(dialog).getByRole('status', { name: 'Cargando total' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Pagar' })).toBeDisabled();

    quote.release();
    expect(await within(dialog).findByRole('alert')).toBeInTheDocument();
  });

  it('shows an error, disables the pay button and retries when the quote fails', async () => {
    server.use(http.get(quoteUrl, serverError, { once: true }));
    const { dialog, user } = await openSummary();

    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('No pudimos calcular el total. Vuelve a intentarlo.');
    expect(within(dialog).getByRole('button', { name: 'Pagar' })).toBeDisabled();

    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await within(dialog).findByRole('button', { name: keyboardPayButton })).toBeEnabled();
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('goes back to the payment form with the delivery and an empty card', async () => {
    const { dialog, user, store } = await openSummary();

    await user.click(within(dialog).getByRole('button', { name: 'Editar datos' }));

    expect(await screen.findByRole('dialog', { name: 'Pago con tarjeta' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Resumen del pago' })).not.toBeInTheDocument();
    expect(store.getState().checkout).toMatchObject({
      step: 'payment',
      card: null,
      paymentSession: null,
      delivery,
      installments: 12,
    });
    expect(screen.getByLabelText('Nombre completo')).toHaveValue(delivery.fullName);
    expect(screen.getByLabelText('Número de la tarjeta')).toHaveValue('');
  });

  it('pays, forgets the payment session and opens the result page', async () => {
    const payment = holdUntilReleased();
    let requestBody: unknown;
    server.use(
      http.post(transactionsUrl, async ({ request }) => {
        requestBody = await request.json();
        await payment.released;
        return HttpResponse.json(aTransaction(), { status: 201 });
      }),
    );
    const { dialog, user, store } = await openSummary();

    await user.click(await within(dialog).findByRole('button', { name: keyboardPayButton }));

    expect(within(dialog).getByRole('button', { name: 'Procesando pago…' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Editar datos' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Cerrar' })).toBeDisabled();
    await waitFor(() =>
      expect(requestBody).toEqual({
        productId: keyboard.id,
        quantity: 1,
        customer: { fullName: 'Ana Pérez', email: 'ana@example.com', phone: '3001234567' },
        delivery: { address: 'Calle 10 # 5-20', city: 'Medellín', department: 'Antioquia' },
        payment: {
          cardToken: cardTokenFixture,
          installments: 12,
          cardBrand: 'visa',
          cardLastFour: '4242',
          acceptanceToken: acceptanceContractsFixture.termsToken,
          acceptPersonalAuth: acceptanceContractsFixture.personalDataToken,
        },
      }),
    );

    payment.release();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Procesando tu pago' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store.getState().checkout).toMatchObject({ step: 'idle', paymentSession: null });
  });

  it('sends a single payment when the pay button is clicked twice', async () => {
    let paymentRequests = 0;
    server.use(
      http.post(transactionsUrl, () => {
        paymentRequests += 1;
        return HttpResponse.json(aTransaction(), { status: 201 });
      }),
    );
    const { dialog, user } = await openSummary();

    await user.dblClick(await within(dialog).findByRole('button', { name: keyboardPayButton }));

    await screen.findByRole('heading', { level: 1, name: 'Procesando tu pago' });
    expect(paymentRequests).toBe(1);
  });

  it('explains a 409 and goes back to the product with the stock refreshed', async () => {
    let isSoldOut = false;
    server.use(
      http.post(transactionsUrl, () => {
        isSoldOut = true;
        return apiError(409, 'OUT_OF_STOCK');
      }),
      http.get(stockUrl, () =>
        HttpResponse.json({ productId: keyboard.id, availableUnits: isSoldOut ? 0 : 25 }),
      ),
    );
    const { dialog, user, store } = await openSummary();

    await user.click(await within(dialog).findByRole('button', { name: keyboardPayButton }));

    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('Este producto se agotó mientras completabas el pago.');
    expect(within(dialog).getByRole('button', { name: keyboardPayButton })).toBeDisabled();

    await user.click(within(alert).getByRole('button', { name: 'Volver al producto' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('Agotado')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: payButtonName })).toBeDisabled();
    expect(store.getState().checkout).toMatchObject({
      step: 'idle',
      paymentSession: null,
      delivery,
    });
  });

  it('shows an error with a retry button when the payment fails for another reason', async () => {
    server.use(http.post(transactionsUrl, serverError, { once: true }));
    const { dialog, user } = await openSummary();

    await user.click(await within(dialog).findByRole('button', { name: keyboardPayButton }));

    const alert = await within(dialog).findByRole('alert');
    expect(alert).toHaveTextContent('No pudimos procesar el pago. Vuelve a intentarlo.');

    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Procesando tu pago' }),
    ).toBeInTheDocument();
  });

  it('closes with Escape, keeps the delivery and returns the focus to the pay button', async () => {
    const { user, store } = await openSummary();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: payButtonName })).toHaveFocus();
    expect(store.getState().checkout).toMatchObject({
      step: 'idle',
      card: null,
      paymentSession: null,
      delivery,
    });
  });

  it('stays open on Escape while the payment is processing', async () => {
    const payment = holdUntilReleased();
    server.use(
      http.post(transactionsUrl, async () => {
        await payment.released;
        return HttpResponse.json(aTransaction(), { status: 201 });
      }),
    );
    const { dialog, user } = await openSummary();
    await user.click(await within(dialog).findByRole('button', { name: keyboardPayButton }));

    await user.keyboard('{Escape}');

    expect(screen.getByRole('dialog', { name: 'Resumen del pago' })).toBeInTheDocument();
    payment.release();
    await screen.findByRole('heading', { level: 1, name: 'Procesando tu pago' });
  });

  it('does not open for a sold out product and goes back to idle with the delivery', async () => {
    const { store } = await renderSummary(headphones, 'Agotado');

    await waitFor(() => expect(store.getState().checkout.step).toBe('idle'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store.getState().checkout).toMatchObject({ paymentSession: null, delivery });
  });
});
