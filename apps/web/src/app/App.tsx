import { Provider } from 'react-redux';
import { AppRoutes } from './router';
import type { AppStore } from './store';

type AppProps = {
  store: AppStore;
};

export function App({ store }: AppProps) {
  return (
    <Provider store={store}>
      <AppRoutes />
    </Provider>
  );
}
