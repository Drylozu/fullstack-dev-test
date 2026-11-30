import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '../app/App';
import { makeStore } from '../app/store';

type UserEventOptions = Parameters<typeof userEvent.setup>[0];

export function renderApp(route = '/', userEventOptions?: UserEventOptions) {
  const store = makeStore();
  const user = userEvent.setup(userEventOptions);
  const view = render(
    <MemoryRouter initialEntries={[route]}>
      <App store={store} />
    </MemoryRouter>,
  );
  return { ...view, store, user };
}
