import '@testing-library/jest-dom';
import { server } from './server';

// fetchBaseQuery builds a Request, which in Node only accepts absolute URLs.
jest.mock('../shared/config/env', () => ({
  env: {
    apiBaseUrl: 'http://localhost/api/v1',
    paymentGatewayBaseUrl: 'http://payment-gateway.test/v1',
    paymentGatewayPublicKey: 'test-public-key',
  },
}));

// jsdom has no showModal, so dialogs get the minimum the payment modal relies on.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
  document.addEventListener('keydown', (event) => {
    const openDialog = document.querySelector('dialog[open]');
    if (event.key !== 'Escape' || !(openDialog instanceof HTMLDialogElement)) return;
    if (openDialog.dispatchEvent(new Event('cancel', { cancelable: true }))) openDialog.close();
  });
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  window.localStorage.clear();
});
afterAll(() => server.close());
