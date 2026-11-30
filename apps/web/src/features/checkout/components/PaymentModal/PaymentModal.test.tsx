import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import {
  acceptanceContractsFixture,
  cardTokenFixture,
  headphones,
  keyboard,
  laptop,
} from '../../../../test/fixtures';
import {
  merchantUrl,
  serverError,
  stockUrl,
  tokenizeCardUrl,
  unprocessableCard,
} from '../../../../test/handlers';
import { renderApp } from '../../../../test/renderApp';
import { server } from '../../../../test/server';
import { CHECKOUT_STORAGE_KEY } from '../../state/checkoutPersistence';

const payButtonName = 'Pagar con tarjeta de crédito';

const savedDelivery = {
  fullName: 'Ana Pérez',
  email: 'ana@example.com',
  phone: '3001234567',
  address: 'Calle 10 # 5-20',
  city: 'Medellín',
  department: 'Antioquia',
};

function storeCheckout(checkout: Record<string, unknown>) {
  window.localStorage.setItem(
    CHECKOUT_STORAGE_KEY,
    JSON.stringify({
      step: 'payment',
      productId: keyboard.id,
      quantity: 1,
      delivery: savedDelivery,
      installments: 3,
      card: null,
      ...checkout,
    }),
  );
}

async function openPaymentModal() {
  const app = renderApp(`/products/${keyboard.id}`);
  await screen.findByText('25 disponibles');
  await app.user.click(screen.getByRole('button', { name: payButtonName }));
  const dialog = await screen.findByRole('dialog', { name: 'Pago con tarjeta' });
  return { ...app, dialog };
}

async function waitForContracts() {
  await screen.findByRole('checkbox', { name: 'Acepto los términos y condiciones de uso' });
}

async function fillCard(user: UserEvent, cardNumber = '4242424242424242') {
  await user.type(screen.getByLabelText('Número de la tarjeta'), cardNumber);
  await user.type(screen.getByLabelText('Nombre del titular'), 'Ana Pérez');
  await user.type(screen.getByLabelText('Vencimiento (MM/AA)'), '1235');
  await user.type(screen.getByLabelText('CVC'), '123');
}

async function fillDelivery(user: UserEvent) {
  await user.type(screen.getByLabelText('Nombre completo'), ' Ana Pérez ');
  await user.type(screen.getByLabelText('Correo electrónico'), 'ana@example.com');
  await user.type(screen.getByLabelText('Celular'), '300 123 4567');
  await user.type(screen.getByLabelText('Dirección'), 'Calle 10 # 5-20');
  await user.type(screen.getByLabelText('Ciudad'), 'Medellín');
  await user.selectOptions(screen.getByLabelText('Departamento'), 'Antioquia');
}

async function acceptTerms(user: UserEvent) {
  await user.click(
    screen.getByRole('checkbox', { name: 'Acepto los términos y condiciones de uso' }),
  );
  await user.click(
    screen.getByRole('checkbox', { name: 'Autorizo el tratamiento de mis datos personales' }),
  );
}

async function fillValidForm(user: UserEvent) {
  await waitForContracts();
  await fillCard(user);
  await user.selectOptions(screen.getByLabelText('Cuotas'), '12');
  await fillDelivery(user);
  await acceptTerms(user);
}

describe('PaymentModal', () => {
  it('opens from the product page with the focus on the card number', async () => {
    const { dialog, store } = await openPaymentModal();

    expect(dialog).toHaveAttribute('open');
    expect(screen.getByLabelText('Número de la tarjeta')).toHaveFocus();
    expect(store.getState().checkout).toMatchObject({ step: 'payment', productId: keyboard.id });
    for (const section of ['Datos de la tarjeta', 'Datos de entrega', 'Términos']) {
      expect(within(dialog).getByRole('group', { name: section })).toBeInTheDocument();
    }
  });

  it('sets the input types and autocomplete for the browser and the keyboard', async () => {
    await openPaymentModal();

    expect(screen.getByLabelText('Número de la tarjeta')).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByLabelText('Número de la tarjeta')).toHaveAttribute(
      'autocomplete',
      'cc-number',
    );
    expect(screen.getByLabelText('Nombre del titular')).toHaveAttribute('autocomplete', 'cc-name');
    expect(screen.getByLabelText('Vencimiento (MM/AA)')).toHaveAttribute('autocomplete', 'cc-exp');
    expect(screen.getByLabelText('CVC')).toHaveAttribute('autocomplete', 'cc-csc');
    expect(screen.getByLabelText('CVC')).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByLabelText('Celular')).toHaveAttribute('inputmode', 'tel');
    expect(screen.getByLabelText('Correo electrónico')).toHaveAttribute('type', 'email');
  });

  it('offers the installments with one by default', async () => {
    await openPaymentModal();

    const installments = screen.getByLabelText('Cuotas');
    expect(installments).toHaveDisplayValue('1 cuota (sin interés)');
    expect(
      within(installments)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      '1 cuota (sin interés)',
      '2 cuotas',
      '3 cuotas',
      '6 cuotas',
      '12 cuotas',
      '24 cuotas',
      '36 cuotas',
    ]);
  });

  it('lists the departments after a placeholder', async () => {
    await openPaymentModal();

    const department = screen.getByLabelText('Departamento');
    expect(department).toHaveDisplayValue('Selecciona un departamento');
    expect(within(department).getAllByRole('option')).toHaveLength(34);
  });

  it('shows every error and focuses the first field when the form is sent empty', async () => {
    const { user } = await openPaymentModal();
    await waitForContracts();

    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    const cardNumber = screen.getByLabelText('Número de la tarjeta');
    expect(cardNumber).toHaveFocus();
    expect(cardNumber).toHaveAttribute('aria-invalid', 'true');
    expect(cardNumber).toHaveAccessibleDescription('Revisa el número de la tarjeta.');
    expect(screen.getByLabelText('Nombre del titular')).toHaveAccessibleDescription(
      'Escribe el nombre del titular.',
    );
    expect(screen.getByLabelText('Vencimiento (MM/AA)')).toHaveAccessibleDescription(
      'Fecha inválida.',
    );
    expect(screen.getByLabelText('CVC')).toHaveAccessibleDescription('El CVC tiene 3 dígitos.');
    for (const label of [
      'Nombre completo',
      'Correo electrónico',
      'Celular',
      'Dirección',
      'Ciudad',
      'Departamento',
    ]) {
      expect(screen.getByLabelText(label)).toHaveAccessibleDescription(
        'Este campo es obligatorio.',
      );
    }
    expect(screen.getAllByText('Debes aceptar este documento para continuar.')).toHaveLength(2);
    expect(screen.getByLabelText('Cuotas')).not.toHaveAttribute('aria-invalid');
  });

  it('focuses the first invalid field when the rest is valid', async () => {
    const { user } = await openPaymentModal();
    await fillValidForm(user);
    await user.clear(screen.getByLabelText('Correo electrónico'));
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@');

    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByLabelText('Correo electrónico')).toHaveFocus();
    expect(screen.getByLabelText('Correo electrónico')).toHaveAccessibleDescription(
      'Revisa el correo electrónico.',
    );
  });

  it('validates a field when it loses focus and clears the error once it is fixed', async () => {
    const { user } = await openPaymentModal();
    const phone = screen.getByLabelText('Celular');

    await user.type(phone, '60112345');
    await user.tab();

    expect(phone).toHaveAccessibleDescription('Escribe un celular de 10 dígitos.');

    await user.clear(phone);
    await user.type(phone, '3001234567');

    expect(phone).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('Escribe un celular de 10 dígitos.')).not.toBeInTheDocument();
  });

  it('does not show errors for fields the shopper has not visited', async () => {
    const { user } = await openPaymentModal();

    await user.type(screen.getByLabelText('Número de la tarjeta'), '42');

    expect(screen.queryByText('Revisa el número de la tarjeta.')).not.toBeInTheDocument();
  });

  it('formats the card number and the expiry date while typing', async () => {
    const { user } = await openPaymentModal();

    await user.type(screen.getByLabelText('Número de la tarjeta'), '42424242424242424242');
    await user.type(screen.getByLabelText('Vencimiento (MM/AA)'), '1235');
    await user.type(screen.getByLabelText('CVC'), '12345');

    expect(screen.getByLabelText('Número de la tarjeta')).toHaveValue('4242 4242 4242 4242 424');
    expect(screen.getByLabelText('Vencimiento (MM/AA)')).toHaveValue('12/35');
    expect(screen.getByLabelText('CVC')).toHaveValue('123');
  });

  it('shows the logo of the brand while the card number is typed', async () => {
    const { user } = await openPaymentModal();
    const cardNumber = screen.getByLabelText('Número de la tarjeta');

    expect(screen.queryByRole('img', { name: /Visa|Mastercard/ })).not.toBeInTheDocument();

    await user.type(cardNumber, '4');
    expect(screen.getByRole('img', { name: 'Visa' })).toBeInTheDocument();

    await user.clear(cardNumber);
    await user.type(cardNumber, '5');
    expect(screen.queryByRole('img', { name: 'Visa' })).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Mastercard' })).not.toBeInTheDocument();

    await user.type(cardNumber, '1');
    expect(screen.getByRole('img', { name: 'Mastercard' })).toBeInTheDocument();

    await user.clear(cardNumber);
    await user.type(cardNumber, '2221');
    expect(screen.getByRole('img', { name: 'Mastercard' })).toBeInTheDocument();
  });

  it('only accepts Visa and Mastercard', async () => {
    const { user } = await openPaymentModal();
    const cardNumber = screen.getByLabelText('Número de la tarjeta');

    await user.type(cardNumber, '6011111111111117');
    await user.tab();

    expect(screen.queryByRole('img', { name: /Visa|Mastercard/ })).not.toBeInTheDocument();
    expect(cardNumber).toHaveAccessibleDescription('Solo aceptamos Visa y Mastercard.');
  });

  it('links each document in a new tab', async () => {
    await openPaymentModal();
    await waitForContracts();

    const [termsLink, personalDataLink] = screen.getAllByRole('link', { name: 'Leer documento' });
    expect(termsLink).toHaveAttribute('href', acceptanceContractsFixture.termsUrl);
    expect(personalDataLink).toHaveAttribute('href', acceptanceContractsFixture.personalDataUrl);
    for (const link of [termsLink, personalDataLink]) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
    expect(termsLink).toHaveAccessibleDescription('Acepto los términos y condiciones de uso');
  });

  it('keeps the continue button disabled while the terms load', async () => {
    let releaseContracts = () => {};
    const contractsReleased = new Promise<void>((resolve) => (releaseContracts = resolve));
    server.use(
      http.get(merchantUrl, async () => {
        await contractsReleased;
        return serverError();
      }),
    );
    await openPaymentModal();

    expect(screen.getByRole('status', { name: 'Cargando términos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();

    releaseContracts();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('shows an error with a retry button when the terms fail to load', async () => {
    server.use(http.get(merchantUrl, serverError, { once: true }));
    const { user } = await openPaymentModal();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No pudimos cargar los términos. Vuelve a intentarlo.');
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeDisabled();

    await user.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    await waitForContracts();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();
  });

  it('tokenizes the card, saves the payment details and opens the summary', async () => {
    let releaseToken = () => {};
    const tokenReleased = new Promise<void>((resolve) => (releaseToken = resolve));
    let tokenizeRequestBody: unknown;
    server.use(
      http.post(tokenizeCardUrl, async ({ request }) => {
        tokenizeRequestBody = await request.json();
        await tokenReleased;
        return HttpResponse.json({
          data: { id: cardTokenFixture, brand: 'VISA', last_four: '4242' },
        });
      }),
    );
    const { user, store } = await openPaymentModal();
    await fillValidForm(user);

    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByRole('button', { name: 'Validando tarjeta…' })).toBeDisabled();
    expect(tokenizeRequestBody).toEqual({
      number: '4242424242424242',
      cvc: '123',
      exp_month: '12',
      exp_year: '35',
      card_holder: 'Ana Pérez',
    });

    releaseToken();

    expect(await screen.findByRole('dialog', { name: 'Resumen del pago' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Pago con tarjeta' })).not.toBeInTheDocument();
    expect(store.getState().checkout).toEqual({
      step: 'summary',
      productId: keyboard.id,
      quantity: 1,
      delivery: { ...savedDelivery, phone: '3001234567' },
      installments: 12,
      card: { brand: 'visa', lastFour: '4242' },
      paymentSession: {
        cardToken: cardTokenFixture,
        termsToken: acceptanceContractsFixture.termsToken,
        personalDataToken: acceptanceContractsFixture.personalDataToken,
      },
    });

    const storedCheckout = window.localStorage.getItem(CHECKOUT_STORAGE_KEY) ?? '';
    expect(storedCheckout).toContain('"lastFour":"4242"');
    for (const secret of [
      cardTokenFixture,
      '4242424242424242',
      acceptanceContractsFixture.termsToken,
    ]) {
      expect(storedCheckout).not.toContain(secret);
    }
  });

  it('keeps the card number, CVC and expiry out of the store', async () => {
    const { user, store } = await openPaymentModal();
    await fillValidForm(user);

    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('dialog', { name: 'Resumen del pago' });

    const state = JSON.stringify(store.getState());
    expect(state).not.toContain('4242424242424242');
    expect(state).not.toContain('12/35');
    expect(state).not.toContain('"cvc"');
  });

  it('shows an error and keeps the data when the tokenization fails', async () => {
    server.use(http.post(tokenizeCardUrl, unprocessableCard));
    const { user, store } = await openPaymentModal();
    await fillValidForm(user);

    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos validar la tarjeta. Revisa los datos y vuelve a intentarlo.',
    );
    expect(screen.getByRole('dialog', { name: 'Pago con tarjeta' })).toBeInTheDocument();
    expect(screen.getByLabelText('Número de la tarjeta')).toHaveValue('4242 4242 4242 4242');
    expect(screen.getByLabelText('Nombre completo')).toHaveValue(' Ana Pérez ');
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();
    expect(store.getState().checkout).toMatchObject({ step: 'payment', card: null });
  });

  it('clears the tokenization error when the shopper tries again', async () => {
    server.use(http.post(tokenizeCardUrl, unprocessableCard, { once: true }));
    const { user, store } = await openPaymentModal();
    await fillValidForm(user);

    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Continuar' }));

    await waitFor(() => expect(store.getState().checkout.step).toBe('summary'));
  });

  it('closes with the close button and returns the focus to the pay button', async () => {
    const { user, store } = await openPaymentModal();
    await user.type(screen.getByLabelText('Número de la tarjeta'), '4242');

    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: payButtonName })).toHaveFocus();
    expect(store.getState().checkout.step).toBe('idle');

    await user.click(screen.getByRole('button', { name: payButtonName }));

    expect(await screen.findByLabelText('Número de la tarjeta')).toHaveValue('');
  });

  it('drops the tokenization when the modal closes before it finishes', async () => {
    let releaseToken = () => {};
    const tokenReleased = new Promise<void>((resolve) => (releaseToken = resolve));
    server.use(
      http.post(tokenizeCardUrl, async () => {
        await tokenReleased;
        return HttpResponse.json({
          data: { id: cardTokenFixture, brand: 'VISA', last_four: '4242' },
        });
      }),
    );
    const { user, store } = await openPaymentModal();
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('button', { name: 'Validando tarjeta…' });

    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    releaseToken();

    await waitFor(() => expect(store.getState().checkout.step).toBe('idle'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(store.getState().checkout).toMatchObject({ step: 'idle', paymentSession: null });
  });

  it('closes with Escape and returns the focus to the pay button', async () => {
    const { user } = await openPaymentModal();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: payButtonName })).toHaveFocus();
  });

  it('keeps the delivery when the shopper edits the data from the summary', async () => {
    const { user } = await openPaymentModal();
    await fillValidForm(user);
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    await screen.findByRole('dialog', { name: 'Resumen del pago' });

    await user.click(screen.getByRole('button', { name: 'Editar datos' }));

    expect(await screen.findByLabelText('Nombre completo')).toHaveValue('Ana Pérez');
    expect(screen.getByLabelText('Cuotas')).toHaveDisplayValue('12 cuotas');
    expect(screen.getByLabelText('Número de la tarjeta')).toHaveValue('');
  });
});

describe('PaymentModal after a reload', () => {
  it('opens again with the delivery filled in and the card empty', async () => {
    storeCheckout({ step: 'payment' });
    renderApp(`/products/${keyboard.id}`);

    await screen.findByRole('dialog', { name: 'Pago con tarjeta' });

    expect(screen.getByLabelText('Nombre completo')).toHaveValue(savedDelivery.fullName);
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue(savedDelivery.email);
    expect(screen.getByLabelText('Celular')).toHaveValue(savedDelivery.phone);
    expect(screen.getByLabelText('Dirección')).toHaveValue(savedDelivery.address);
    expect(screen.getByLabelText('Ciudad')).toHaveValue(savedDelivery.city);
    expect(screen.getByLabelText('Departamento')).toHaveValue(savedDelivery.department);
    expect(screen.getByLabelText('Cuotas')).toHaveDisplayValue('3 cuotas');
    expect(screen.getByLabelText('Número de la tarjeta')).toHaveValue('');
    expect(screen.getByLabelText('Nombre del titular')).toHaveValue('');
    expect(screen.getByLabelText('Vencimiento (MM/AA)')).toHaveValue('');
    expect(screen.getByLabelText('CVC')).toHaveValue('');
  });

  it('goes back to the payment step when the summary lost its payment session', async () => {
    storeCheckout({ step: 'summary', card: { brand: 'visa', lastFour: '4242' } });
    const { store } = renderApp(`/products/${keyboard.id}`);

    await screen.findByRole('dialog', { name: 'Pago con tarjeta' });

    expect(store.getState().checkout).toMatchObject({ step: 'payment', card: null });
    expect(screen.getByLabelText('Nombre completo')).toHaveValue(savedDelivery.fullName);
  });

  it('stays closed on the page of another product', async () => {
    storeCheckout({ step: 'payment', productId: laptop.id });
    renderApp(`/products/${keyboard.id}`);

    expect(await screen.findByText('25 disponibles')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('stays closed and goes back to idle with the delivery when the product sold out', async () => {
    storeCheckout({ step: 'payment', productId: headphones.id });
    const { store } = renderApp(`/products/${headphones.id}`);

    expect(await screen.findByText('Agotado')).toBeInTheDocument();
    await waitFor(() => expect(store.getState().checkout.step).toBe('idle'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store.getState().checkout.delivery).toEqual(savedDelivery);
  });

  it('waits for the stock before opening again', async () => {
    let releaseStock = () => {};
    const stockReleased = new Promise<void>((resolve) => (releaseStock = resolve));
    server.use(
      http.get(stockUrl, async () => {
        await stockReleased;
        return HttpResponse.json({ productId: keyboard.id, availableUnits: 25 });
      }),
    );
    storeCheckout({ step: 'payment' });
    renderApp(`/products/${keyboard.id}`);

    await screen.findByRole('heading', { level: 1, name: keyboard.name });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    releaseStock();
    expect(await screen.findByRole('dialog', { name: 'Pago con tarjeta' })).toBeInTheDocument();
  });

  it('starts clean when the stored checkout is corrupt', async () => {
    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, '{"step":"payment"');
    const { store } = renderApp(`/products/${keyboard.id}`);

    expect(await screen.findByText('25 disponibles')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(store.getState().checkout.step).toBe('idle');
  });
});
