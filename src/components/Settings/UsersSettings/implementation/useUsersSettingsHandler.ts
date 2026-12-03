import { useCallback, useState } from 'react';

import { usePosStore } from '@/store/pos-store';

import type { UserFormMode } from '../UserForm/implementation/useUserFormHandler';

export function useUsersSettingsHandler() {
  const { users, toggleUser, showGlobalToast } = usePosStore();
  const [form, setForm] = useState<UserFormMode | null>(null);

  return {
    users: users.map((user, i) => {
      const isOwner = user.role === 'Owner';
      return {
        name: user.name,
        active: user.active,
        initials: user.name
          .split(' ')
          .map((w) => w[0])
          .join('')
          .slice(0, 2)
          .toUpperCase(),
        sub: !user.active
          ? `${user.role} · deactivated`
          : isOwner || user.pin
            ? `${user.role} · PIN set`
            : `${user.role} · no PIN yet, can't sign in`,
        // Every user can have their PIN set; only cashiers can be switched off.
        pinAction: isOwner ? 'Change PIN' : user.pin ? 'Change PIN' : 'Set PIN',
        editPin: () =>
          setForm(isOwner ? { kind: 'owner' } : { kind: 'pin', index: i, name: user.name }),
        toggleLabel: isOwner ? null : user.active ? 'Deactivate' : 'Reactivate',
        toggle: () => {
          if (isOwner) return;
          toggleUser(i);
          showGlobalToast(user.active ? `${user.name} deactivated` : `${user.name} reactivated`);
        },
      };
    }),
    form,
    openAdd: useCallback(() => setForm({ kind: 'add' }), []),
    closeForm: useCallback(() => setForm(null), []),
  };
}
