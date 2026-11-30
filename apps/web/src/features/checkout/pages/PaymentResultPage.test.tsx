import { act, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { aTransaction, keyboard, transactionId } from '../../../test/fixtures';
import { apiError, serverError, stockUrl, transactionUrl } from '../../../test/handlers';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';
import type { TransactionStatus } from '../domain/transactionStatus';
import { CHECKOUT_STORAGE_KEY } from '../state/checkoutPersistence';

const resultRoute = `/checkout/result/${transactionId}`;

const savedDelivery = {
  fullName: 'Ana Pérez',
  email: 'ana@example.com',
  phone: '3001234567',
  address: 'Calle 10 # 5-20',
  city: 'Medellín',
  department: 'Antioquia',
};

function renderResult(route = resultRoute) {
  return renderApp(route, { advanceTimers: jest.advanceTimersByTime });
}

async function advanceTime(milliseconds: number) {
  await act(() => jest.advanceTimersByTimeAsync(milliseconds));
}

// React renders only when act ends, so each second needs its own act to schedule the next one.
async function advanceSeconds(seconds: number) {
  for (let second = 0; second < seconds; second++) await advanceTime(1_000);
}

function answerWith(...statuses: TransactionStatus[]) {
  const requests = { count: 0 };
  server.use(
    http.get(transactionUrl, () => {
      const status = statuses[Math.min(requests.count, statuses.length - 1)];
      requests.count += 1;
      return HttpResponse.json(aTransaction({ status }));
    }),
  );
  return requests;
}

// Node's fetch delivers the response through process.nextTick, so that one stays real.
beforeEach(() => jest.useFakeTimers({ doNotFake: ['nextTick'] }));

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

describe('PaymentResultPage', () => {
  it('polls every 2 s while pending and stops once the payment is approved', async () => {
    window.localStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({
        step: 'payment',
        productId: keyboard.id,
        quantity: 1,
        delivery: savedDelivery,
        installments: 12,
        card: { brand: 'visa', lastFour: '4242' },
      }),
    );
    const requests = answerWith('PENDING', 'PENDING', 'APPROVED');
    const { store } = renderResult();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Procesando tu pago' }),
    ).toBeInTheDocument();
    expect(requests.count).toBe(1);
    expect(store.getState().checkout.step).toBe('payment');

    await advanceTime(2_000);
    expect(requests.count).toBe(2);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Procesando tu pago' }),
    ).toBeInTheDocument();

    await advanceTime(2_000);
    expect(screen.getByRole('heading', { level: 1, name: 'Pago aprobado' })).toBeInTheDocument();
    expect(requests.count).toBe(3);

    await advanceTime(6_000);
    expect(requests.count).toBe(3);
    expect(store.getState().checkout).toMatchObject({
      step: 'idle',
      card: null,
      paymentSession: null,
      delivery: savedDelivery,
    });
  });

  it('shows the reference, total, card, installments and address of an approved payment', async () => {
    answerWith('APPROVED');
    renderResult();

    await screen.findByRole('heading', { level: 1, name: 'Pago aprobado' });

    const transaction = aTransaction();
    expect(screen.getByText('Referencia').closest('div')).toHaveTextContent(transaction.reference);
    expect(screen.getByText('Total').closest('div')).toHaveTextContent(/402\.900/);
    expect(screen.getByText('Tarjeta').closest('div')).toHaveTextContent('•••• 4242');
    expect(screen.getByRole('img', { name: 'Visa' })).toBeInTheDocument();
    expect(screen.getByText('Cuotas').closest('div')).toHaveTextContent('12 cuotas');
    expect(screen.getByText('Lo enviaremos a Calle 10 # 5-20, Medellín.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a la tienda' })).toHaveAttribute('href', '/');
  });

  it.each([
    ['DECLINED', 'Pago rechazado', 'Tu banco no aprobó el pago. No se hizo ningún cobro.'],
    [
      'ERROR',
      'No pudimos procesar el pago',
      'No se hizo ningún cobro. Puedes intentarlo de nuevo.',
    ],
  ] as const)('explains a %s payment without the details', async (status, title, description) => {
    answerWith(status);
    renderResult();

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(description)).toBeInTheDocument();
    expect(screen.queryByText('Referencia')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a la tienda' })).toBeInTheDocument();
    expect(screen.getByText('Te llevamos al producto en 10 s')).toBeInTheDocument();
  });

  it('shows a voided payment as final', async () => {
    answerWith('VOIDED');
    renderResult();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pago anulado' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a la tienda' })).toBeInTheDocument();
  });

  it('stops polling after 60 s and lets the shopper check again', async () => {
    let isApproved = false;
    let requests = 0;
    server.use(
      http.get(transactionUrl, () => {
        requests += 1;
        return HttpResponse.json(aTransaction({ status: isApproved ? 'APPROVED' : 'PENDING' }));
      }),
    );
    const { user } = renderResult();
    await screen.findByRole('heading', { level: 1, name: 'Procesando tu pago' });

    await advanceTime(59_000);
    expect(
      screen.queryByText('Seguimos esperando la confirmación del banco.'),
    ).not.toBeInTheDocument();

    await advanceTime(1_000);
    expect(screen.getByText('Seguimos esperando la confirmación del banco.')).toBeInTheDocument();
    expect(screen.queryByText('Esto puede tardar unos segundos.')).not.toBeInTheDocument();
    const requestsAtTimeout = requests;

    await advanceTime(10_000);
    expect(requests).toBe(requestsAtTimeout);

    isApproved = true;
    await user.click(screen.getByRole('button', { name: 'Consultar de nuevo' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pago aprobado' }),
    ).toBeInTheDocument();
    expect(requests).toBe(requestsAtTimeout + 1);
  });

  it('counts down out loud and takes the shopper to the product with the new stock', async () => {
    answerWith('APPROVED');
    server.use(
      http.get(stockUrl, () => HttpResponse.json({ productId: keyboard.id, availableUnits: 24 })),
    );
    renderResult();
    await screen.findByRole('heading', { level: 1, name: 'Pago aprobado' });

    const countdown = screen.getByText('Te llevamos al producto en 10 s');
    expect(countdown).toHaveAttribute('aria-live', 'polite');

    await advanceSeconds(1);
    expect(countdown).toHaveTextContent('Te llevamos al producto en 9 s');

    await advanceSeconds(9);
    expect(
      await screen.findByRole('heading', { level: 1, name: keyboard.name }),
    ).toBeInTheDocument();
    expect(await screen.findByText('24 disponibles')).toBeInTheDocument();
  });

  it.each([
    ['a missing transaction', `/checkout/result/${crypto.randomUUID()}`],
    ['an id that is not a UUID', '/checkout/result/abc'],
  ])('shows a not found page for %s', async (_description, route) => {
    server.use(
      http.get(transactionUrl, ({ params }) =>
        params.transactionId === 'abc'
          ? apiError(400, 'VALIDATION_ERROR')
          : apiError(404, 'TRANSACTION_NOT_FOUND'),
      ),
    );
    renderResult(route);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'No encontramos esta transacción' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a la tienda' })).toHaveAttribute('href', '/');
  });

  it('shows an error with a retry button when the transaction cannot be loaded', async () => {
    server.use(http.get(transactionUrl, serverError, { once: true }));
    const { user } = renderResult();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'No pudimos consultar el pago. Revisa tu conexión y vuelve a intentarlo.',
    );

    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Procesando tu pago' }),
    ).toBeInTheDocument();
  });
});
