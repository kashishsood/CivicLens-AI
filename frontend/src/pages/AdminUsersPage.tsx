import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldAlert, UserPlus, Users, CheckCircle2, AlertCircle } from 'lucide-react';
import { Navbar } from '../components/common/Navbar';
import { Footer } from '../components/common/Footer';
import { authApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { User, UserRole } from '../types';

export const AdminUsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('authority');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ['admin-users'],
    queryFn: authApi.listUsers,
  });

  const createUserMutation = useMutation({
    mutationFn: () => authApi.createUser(name, email, password, role),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['authority-staff'] });
      setName('');
      setEmail('');
      setPassword('');
      setRole('authority');
      setFeedback({ type: 'success', text: `Created ${created.role} account for ${created.email}.` });
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to create user account.',
      });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, nextRole }: { userId: number; nextRole: string }) =>
      authApi.updateUserRole(userId, nextRole),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['authority-staff'] });
      setFeedback({ type: 'success', text: `Updated ${updated.email} role to ${updated.role}.` });
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to update user role.',
      });
    },
  });

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    createUserMutation.mutate();
  };

  const citizenCount = users.filter((u) => u.role === 'citizen').length;
  const authorityCount = users.filter((u) => u.role === 'authority').length;
  const adminCount = users.filter((u) => u.role === 'admin').length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 text-purple-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <ShieldAlert className="w-4 h-4" /> System Administration
          </div>
          <h1 className="text-3xl font-extrabold text-white">User & Role Management</h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage municipal authority officers, administrators, and citizen accounts
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="glass-panel p-4 border-l-4 border-l-blue-500">
            <span className="text-xs text-slate-400 font-medium">Total Accounts</span>
            <span className="text-2xl font-bold text-white mt-2 block">{users.length}</span>
          </div>
          <div className="glass-panel p-4 border-l-4 border-l-emerald-500">
            <span className="text-xs text-slate-400 font-medium">Citizens</span>
            <span className="text-2xl font-bold text-emerald-400 mt-2 block">{citizenCount}</span>
          </div>
          <div className="glass-panel p-4 border-l-4 border-l-cyan-500">
            <span className="text-xs text-slate-400 font-medium">Authority Officers</span>
            <span className="text-2xl font-bold text-cyan-400 mt-2 block">{authorityCount}</span>
          </div>
          <div className="glass-panel p-4 border-l-4 border-l-purple-500">
            <span className="text-xs text-slate-400 font-medium">Administrators</span>
            <span className="text-2xl font-bold text-purple-400 mt-2 block">{adminCount}</span>
          </div>
        </div>

        {feedback && (
          <div
            className={`mb-6 p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {feedback.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Create Staff / User Form */}
          <div className="glass-panel p-6 h-fit">
            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-purple-400" /> Provision New Account
            </h2>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Officer Name"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="officer3@civiclens.gov"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-purple-500"
                >
                  <option value="authority">Municipal Authority</option>
                  <option value="admin">Administrator</option>
                  <option value="citizen">Citizen</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={createUserMutation.isPending}
                className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 text-white font-semibold rounded-lg text-sm transition-all"
              >
                {createUserMutation.isPending ? 'Creating...' : 'Create User'}
              </button>
            </form>
          </div>

          {/* Users Table */}
          <div className="lg:col-span-2 glass-panel overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-blue-400" /> Registered Users
              </h2>
            </div>

            {isLoading ? (
              <div className="p-10 text-center text-slate-400 animate-pulse">Loading users...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-slate-950/80 text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="py-3 px-4 font-semibold">ID</th>
                      <th className="py-3 px-4 font-semibold">User</th>
                      <th className="py-3 px-4 font-semibold">Role</th>
                      <th className="py-3 px-4 font-semibold">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-500">#{u.id}</td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-white">{u.name}</div>
                          <div className="text-xs text-slate-400">{u.email}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={u.role}
                            disabled={u.id === currentUser?.id || updateRoleMutation.isPending}
                            onChange={(e) =>
                              updateRoleMutation.mutate({ userId: u.id, nextRole: e.target.value })
                            }
                            className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-200 focus:outline-none focus:border-purple-500 disabled:opacity-60"
                          >
                            <option value="citizen">Citizen</option>
                            <option value="authority">Authority</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-400">
                          {new Date(u.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
