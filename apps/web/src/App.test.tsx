import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

describe('App', () => {
  it('renders the heading', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: 'Get started' }),
    ).toBeInTheDocument();
  });

  it('increments the counter on each click', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Count is 0' }));
    await user.click(screen.getByRole('button', { name: 'Count is 1' }));

    expect(
      screen.getByRole('button', { name: 'Count is 2' }),
    ).toBeInTheDocument();
  });
});
