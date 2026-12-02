import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AvatarPicker } from './AvatarPicker/AvatarPicker';
import { Avatar } from './Avatar/Avatar';
import { Badge } from './Badge/Badge';
import { Checkbox } from './Checkbox/Checkbox';
import { Chip } from './Chip/Chip';
import { CodeInput } from './CodeInput/CodeInput';
import { EmptyState } from './EmptyState/EmptyState';
import { Select } from './Select/Select';
import { Switch } from './Switch/Switch';
import { Tabs } from './Tabs/Tabs';
import { Toast } from './Toast/Toast';

describe('shared components', () => {
  it('renders a badge with a status variant', () => {
    render(<Badge variant="active">Активен</Badge>);

    expect(screen.getByText('Активен')).toHaveClass(/active/);
  });

  it('marks an active chip as pressed', () => {
    render(<Chip active>Все</Chip>);

    expect(screen.getByRole('button', { name: 'Все' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls onChange when a code digit is entered', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<CodeInput value="" onChange={onChange} />);

    await user.type(screen.getByLabelText('Код подтверждения, цифра 1'), '1');

    expect(onChange).toHaveBeenCalledWith('1');
  });

  it('renders a labelled switch', () => {
    render(<Switch label="Дублировать напоминания" />);

    expect(screen.getByRole('checkbox', { name: 'Дублировать напоминания' })).toBeInTheDocument();
  });

  it('renders a labelled checkbox', () => {
    render(<Checkbox label="Согласен с условиями" />);

    expect(screen.getByRole('checkbox', { name: 'Согласен с условиями' })).toBeInTheDocument();
  });

  it('renders a select with options', () => {
    render(
      <Select aria-label="Статус" defaultValue="active">
        <option value="draft">Черновик</option>
        <option value="active">Активен</option>
      </Select>,
    );

    expect(screen.getByRole('combobox', { name: 'Статус' })).toHaveValue('active');
  });

  it('uses alert semantics for an error toast', () => {
    render(<Toast variant="error">Не удалось отправить письмо</Toast>);

    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось отправить письмо');
  });

  it('renders an empty state with an action', () => {
    render(
      <EmptyState
        title="Нет целей"
        description="Создайте первую цель"
        action={<button>Создать</button>}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Нет целей' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Создать' })).toBeInTheDocument();
  });

  it('calls onChange when a tab is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Tabs
        items={[
          { id: 'all', label: 'Все' },
          { id: 'active', label: 'Активные' },
        ]}
        value="all"
        onChange={onChange}
        label="Фильтр целей"
      />,
    );

    await user.click(screen.getByRole('tab', { name: 'Активные' }));

    expect(onChange).toHaveBeenCalledWith('active');
  });

  it('calls onChange when an avatar is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<AvatarPicker value={1} onChange={onChange} avatars={[1, 2]} />);

    await user.click(screen.getByRole('button', { name: 'Аватар 2' }));

    expect(onChange).toHaveBeenCalledWith(2);
  });

  it('renders an avatar image from the backend', () => {
    const { container } = render(
      <Avatar avatarId={1} src="/api/v1/profiles/avatars/avatar_01" label="Пользователь" />,
    );

    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/api/v1/profiles/avatars/avatar_01',
    );
  });
});
