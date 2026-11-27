'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { KeyRound, Loader2, Pencil, Plus, Trash2, UserRoundCog, X } from 'lucide-react';

interface Receptionist {
  id: string;
  username: string;
  displayName: string;
  createdAt: string;
}

const emptyForm = { username: '', displayName: '', password: '' };

export default function ReceptionistsPage() {
  const [accounts, setAccounts] = useState<Receptionist[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState<Receptionist | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadAccounts = useCallback(() => {
    return fetch('/api/users', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load accounts.');
        setAccounts(result);
      })
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Could not load accounts.');
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setNotice('');
    setIsModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setForm(emptyForm);
    setIsModalOpen(false);
  }

  function startEdit(account: Receptionist) {
    setEditing(account);
    setForm({
      username: account.username,
      displayName: account.displayName,
      password: '',
    });
    setError('');
    setNotice('');
    setIsModalOpen(true);
  }

  async function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSaving(true);
    try {
      const response = await fetch(editing ? `/api/users/${editing.id}` : '/api/users', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editing
            ? {
                username: form.username,
                displayName: form.displayName,
                ...(form.password ? { password: form.password } : {}),
              }
            : form
        ),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save account.');
      setNotice(editing ? 'Receptionist account updated.' : 'Receptionist account created.');
      closeModal();
      await loadAccounts();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save account.');
    } finally {
      setIsSaving(false);
    }
  }

  async function removeAccount(account: Receptionist) {
    if (!window.confirm(`Remove receptionist account "${account.username}"?`)) return;
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/users/${account.id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not remove account.');
      setNotice('Receptionist account removed.');
      await loadAccounts();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : 'Could not remove account.');
    }
  }

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0A1628] lg:text-3xl">Receptionist accounts</h1>
          <p className="mt-1 text-sm text-gray-500">Create accounts, update access, or remove a receptionist.</p>
        </div>
        <button
          onClick={openCreate}
          className="btn-primary flex items-center justify-center gap-2"
        >
          <Plus size={18} />
          Add receptionist
        </button>
      </div>

      {(error || notice) && (
        <p
          role={error ? 'alert' : 'status'}
          className={`mb-4 rounded-lg px-4 py-3 text-sm ${error ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}
        >
          {error || notice}
        </p>
      )}

      <section className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-gray-500">
            <Loader2 className="animate-spin" size={18} /> Loading accounts...
          </div>
        ) : accounts.length ? (
          <ul className="divide-y divide-gray-100">
            {accounts.map((account) => (
              <li key={account.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-[#1A3A5C]">
                    <UserRoundCog size={21} />
                  </div>
                  <div>
                    <p className="font-semibold text-[#0A1628]">{account.displayName}</p>
                    <p className="text-sm text-gray-500">@{account.username}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(account)}
                    className="btn-secondary flex items-center gap-2 text-sm"
                  >
                    <Pencil size={15} /> Edit / password
                  </button>
                  <button
                    onClick={() => void removeAccount(account)}
                    aria-label={`Remove ${account.username}`}
                    className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-10 text-center text-sm text-gray-500">No receptionist accounts yet.</div>
        )}
      </section>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={saveAccount} className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0A1628]">
                {editing ? 'Edit receptionist' : 'Add receptionist'}
              </h2>
              <button type="button" onClick={closeModal} aria-label="Close dialog">
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">
                Display name
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={form.displayName}
                  onChange={(event) => setForm({ ...form, displayName: event.target.value })}
                  className="input-field mt-1"
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                Username
                <input
                  required
                  minLength={3}
                  maxLength={32}
                  pattern="[a-zA-Z0-9._-]+"
                  value={form.username}
                  onChange={(event) => setForm({ ...form, username: event.target.value })}
                  className="input-field mt-1"
                />
              </label>
              <label className="block text-sm font-medium text-gray-700">
                {editing ? 'New password (leave blank to keep current)' : 'Password'}
                <span className="relative mt-1 block">
                  <KeyRound size={16} className="absolute left-3 top-3 text-gray-400" />
                  <input
                    required={!editing}
                    minLength={12}
                    maxLength={128}
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) => setForm({ ...form, password: event.target.value })}
                    className="input-field pl-9"
                  />
                </span>
                <span className="mt-1 block text-xs font-normal text-gray-500">At least 12 characters.</span>
              </label>
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={isSaving} className="btn-primary disabled:opacity-60">
                {isSaving ? 'Saving…' : editing ? 'Save changes' : 'Create account'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
