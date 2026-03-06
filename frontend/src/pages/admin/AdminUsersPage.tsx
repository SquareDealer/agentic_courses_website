import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Badge from '../../components/Badge';
import Button from '../../components/Button';
import ErrorBlock from '../../components/ErrorBlock';
import LoadingSpinner from '../../components/LoadingSpinner';
import { getAdminUsers } from '../../lib/api';
import type { User } from '../../types';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setUsers(await getAdminUsers());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  return (
    <section>
      <div className="flex items-center gap-3 mb-6">
        <Button
          variant="secondary"
          onClick={() => {
            if (window.history.length > 1) {
              navigate(-1);
            } else {
              navigate('/admin');
            }
          }}
        >
          ← Back
        </Button>
        <h2 className="text-2xl font-semibold">Admin — Users</h2>
      </div>

      {loading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {error && <ErrorBlock message={error} onRetry={() => void load()} />}

      {!loading && !error && users.length === 0 && (
        <p className="text-text-secondary py-12 text-center">No users found.</p>
      )}

      {!loading && users.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-border-light text-left">
                <th className="py-3 pr-4 font-medium text-text-secondary">Email</th>
                <th className="py-3 pr-4 font-medium text-text-secondary">Role</th>
                <th className="py-3 font-medium text-text-secondary">ID</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-border-light">
                  <td className="py-3 pr-4 font-medium">{u.email}</td>
                  <td className="py-3 pr-4">
                    <Badge variant={u.role === 'ADMIN' ? 'warning' : 'neutral'}>
                      {u.role}
                    </Badge>
                  </td>
                  <td className="py-3 text-text-tertiary font-mono text-xs">
                    {u.id}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
