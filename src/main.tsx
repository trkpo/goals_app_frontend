import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { IS_MOCK_ENABLED } from '@/shared/config/env';
import '@/app/styles/global.css';

const bootstrap = async () => {
  if (IS_MOCK_ENABLED) {
    const { worker } = await import('@/shared/mocks/browser');
    await worker.start({ onUnhandledRequest: 'bypass' }).catch(() => undefined);
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
};

void bootstrap();
