import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../services/store';
import api from '../services/api';
import { motion } from 'framer-motion';
import {
  FiUsers, FiMessageSquare, FiPhone, FiUsers as FiGroups,
  FiShield, FiArrowLeft, FiSearch, FiTrash2, FiSlash,
  FiCheckCircle, FiBarChart2,
  FiRefreshCw, FiChevronLeft, FiChevronRight,
  FiRadio,
} from 'react-icons/fi';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-start gap-4`}
    >
      <div className={`w-12 h-12 ${color} rounded-xl flex items-center justify-center flex-shrink-0`}>
        <Icon size={22} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value?.toLocaleString() ?? '—'}</p>
        <p className="text-sm font-medium text-gray-700">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  );
}

// ── User Row ──────────────────────────────────────────────────────────────────
function UserRow({ user, onBan, onUnban, onMakeAdmin, onRemoveAdmin, onDelete, isMe }) {
  const isBanned = user.is_banned;
  const isAdmin = user.is_admin;

  return (
    <tr className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 overflow-hidden">
            {user.avatar_url
              ? <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
              : user.full_name?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="font-semibold text-sm text-gray-900 truncate">{user.full_name}</p>
              {isAdmin && (
                <span className="bg-blue-100 text-blue-700 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">Admin</span>
              )}
              {isBanned && (
                <span className="bg-red-100 text-red-600 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">Banned</span>
              )}
            </div>
            <p className="text-xs text-gray-500 truncate">{user.phone_number}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3 text-xs text-gray-500 hidden md:table-cell">
        {user.email || '—'}
      </td>
      <td className="px-4 py-3 text-xs text-gray-500 hidden lg:table-cell">
        {user.created_at ? format(new Date(user.created_at), 'MMM d, yyyy') : '—'}
      </td>
      <td className="px-4 py-3 text-xs text-center hidden md:table-cell">
        <span className="font-medium text-gray-700">{user.message_count ?? 0}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1 justify-end relative">
          {!isMe && (
            <>
              {isBanned ? (
                <button onClick={() => onUnban(user.id)}
                  className="p-1.5 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg transition text-xs flex items-center gap-1">
                  <FiCheckCircle size={13} /> Unban
                </button>
              ) : (
                <button onClick={() => onBan(user.id)}
                  className="p-1.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition text-xs flex items-center gap-1">
                  <FiSlash size={13} /> Ban
                </button>
              )}
              {isAdmin ? (
                <button onClick={() => onRemoveAdmin(user.id)}
                  className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition text-xs hidden lg:flex items-center gap-1">
                  <FiShield size={13} /> Remove Admin
                </button>
              ) : (
                <button onClick={() => onMakeAdmin(user.id)}
                  className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition text-xs hidden lg:flex items-center gap-1">
                  <FiShield size={13} /> Make Admin
                </button>
              )}
              <button onClick={() => { if (window.confirm(`Delete ${user.full_name}? This is irreversible.`)) onDelete(user.id); }}
                className="p-1.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition">
                <FiTrash2 size={13} />
              </button>
            </>
          )}
          {isMe && <span className="text-xs text-gray-400 italic">You</span>}
        </div>
      </td>
    </tr>
  );
}

// ── Admin Page ────────────────────────────────────────────────────────────────
function AdminPage() {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [tab, setTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [users, setUsers] = useState([]);
  const [usersMeta, setUsersMeta] = useState({ total: 0, pages: 1, page: 1 });
  const [usersSearch, setUsersSearch] = useState('');
  const [usersFilter, setUsersFilter] = useState('all');
  const [groups, setGroups] = useState([]);
  const [groupsMeta, setGroupsMeta] = useState({ total: 0, pages: 1, page: 1 });
  const [messages, setMessages] = useState([]);
  const [messagesMeta, setMessagesMeta] = useState({ total: 0, pages: 1, page: 1 });
  const [msgsSearch, setMsgsSearch] = useState('');
  const [_loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [broadcastText, setBroadcastText] = useState('');

  useEffect(() => { checkAdminStatus(); }, []);
  useEffect(() => { if (isAdmin && tab === 'dashboard') { loadStats(); loadActivity(); } }, [isAdmin, tab]);
  useEffect(() => { if (isAdmin && tab === 'users') loadUsers(); }, [isAdmin, tab, usersSearch, usersFilter, usersMeta.page]);
  useEffect(() => { if (isAdmin && tab === 'groups') loadGroups(); }, [isAdmin, tab, groupsMeta.page]);
  useEffect(() => { if (isAdmin && tab === 'messages') loadMessages(); }, [isAdmin, tab, msgsSearch, messagesMeta.page]);

  const [noAdmin, setNoAdmin] = useState(false);

  const checkAdminStatus = async () => {
    try {
      const { data } = await api.get('/admin/me');
      if (!data.is_admin) {
        // Check if any admin exists at all
        setNoAdmin(true);
        setCheckingAdmin(false);
        return;
      }
      setIsAdmin(true);
    } catch {
      setNoAdmin(true);
    } finally {
      setCheckingAdmin(false);
    }
  };

  const claimAdmin = async () => {
    try {
      await api.post('/admin/setup');
      toast.success('You are now admin!');
      setIsAdmin(true);
      setNoAdmin(false);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to claim admin');
    }
  };

  const loadStats = async () => {
    try {
      const { data } = await api.get('/admin/dashboard');
      setStats(data.stats);
    } catch { toast.error('Failed to load stats'); }
    finally { setLoading(false); }
  };

  const loadActivity = async () => {
    try {
      const { data } = await api.get('/admin/stats/activity?days=7');
      setActivity(data.activity || []);
    } catch {}
  };

  const loadUsers = async (pg) => {
    try {
      const page = pg || usersMeta.page;
      const params = new URLSearchParams({ page, per_page: 20, search: usersSearch, filter: usersFilter });
      const { data } = await api.get(`/admin/users?${params}`);
      setUsers(data.users || []);
      setUsersMeta({ total: data.total, pages: data.pages, page: data.page });
    } catch { toast.error('Failed to load users'); }
  };

  const loadGroups = async (pg) => {
    try {
      const page = pg || groupsMeta.page;
      const { data } = await api.get(`/admin/groups?page=${page}`);
      setGroups(data.groups || []);
      setGroupsMeta({ total: data.total, pages: data.pages, page: data.page });
    } catch {}
  };

  const loadMessages = async (pg) => {
    try {
      const page = pg || messagesMeta.page;
      const { data } = await api.get(`/admin/messages?page=${page}&search=${encodeURIComponent(msgsSearch)}`);
      setMessages(data.messages || []);
      setMessagesMeta({ total: data.total, pages: data.pages, page: data.page });
    } catch {}
  };

  const banUser = async (id) => {
    try {
      await api.put(`/admin/users/${id}/ban`);
      toast.success('User banned');
      loadUsers();
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const unbanUser = async (id) => {
    try {
      await api.put(`/admin/users/${id}/unban`);
      toast.success('User unbanned');
      loadUsers();
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const makeAdmin = async (id) => {
    try {
      await api.put(`/admin/users/${id}/make-admin`);
      toast.success('Admin granted');
      loadUsers();
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const removeAdmin = async (id) => {
    try {
      await api.put(`/admin/users/${id}/remove-admin`);
      toast.success('Admin removed');
      loadUsers();
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const deleteUser = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`);
      toast.success('User deleted');
      loadUsers();
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const deleteGroup = async (id) => {
    if (!window.confirm('Delete this group permanently?')) return;
    try {
      await api.delete(`/admin/groups/${id}`);
      toast.success('Group deleted');
      loadGroups();
    } catch (e) { toast.error(e.response?.data?.error || 'Failed'); }
  };

  const removeMessage = async (id) => {
    try {
      await api.delete(`/admin/messages/${id}`);
      toast.success('Message removed');
      loadMessages();
    } catch (e) { toast.error('Failed'); }
  };

  const sendBroadcast = async () => {
    if (!broadcastText.trim()) return;
    try {
      await api.post('/admin/broadcast', { content: broadcastText });
      toast.success('Broadcast sent to all users');
      setBroadcastText('');
    } catch { toast.error('Failed'); }
  };

  if (checkingAdmin) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-600">Verifying access...</p>
        </div>
      </div>
    );
  }

  if (noAdmin && !isAdmin) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full mx-4 text-center border border-gray-100">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FiShield size={28} className="text-blue-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Admin Setup</h2>
          <p className="text-gray-500 text-sm mb-6">
            No administrator exists yet. You can claim admin access to manage this Bitese instance.
          </p>
          <button onClick={claimAdmin}
            className="w-full py-3 bg-[#008069] hover:bg-[#006d58] text-white font-semibold rounded-xl transition mb-3">
            Claim Admin Access
          </button>
          <button onClick={() => navigate('/')}
            className="w-full py-3 text-gray-500 hover:text-gray-700 text-sm font-medium transition">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: FiBarChart2 },
    { id: 'users', label: 'Users', icon: FiUsers },
    { id: 'groups', label: 'Groups', icon: FiGroups },
    { id: 'messages', label: 'Messages', icon: FiMessageSquare },
    { id: 'broadcast', label: 'Broadcast', icon: FiRadio },
  ];

  const maxActivity = Math.max(...activity.map(a => a.messages), 1);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* ── Header ── */}
      <div className="bg-[#008069] text-white px-4 py-3 flex items-center gap-3 shadow-md flex-shrink-0">
        <button onClick={() => navigate('/')} className="p-2 hover:bg-white/10 rounded-full transition">
          <FiArrowLeft size={20} />
        </button>
        <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
          <FiShield size={18} />
        </div>
        <div>
          <h1 className="font-bold text-lg leading-tight">Admin Panel</h1>
          <p className="text-white/70 text-xs">Bitese Management</p>
        </div>
        <div className="ml-auto">
          <button onClick={() => { loadStats(); loadActivity(); }} className="p-2 hover:bg-white/10 rounded-full transition" title="Refresh">
            <FiRefreshCw size={18} />
          </button>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="bg-white border-b border-gray-200 px-4 overflow-x-auto flex-shrink-0">
        <div className="flex min-w-max">
          {TABS.map(t => {
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                  tab === t.id ? 'border-[#008069] text-[#008069]' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Icon size={16} /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6">

        {/* ── Dashboard ── */}
        {tab === 'dashboard' && (
          <div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard icon={FiUsers} label="Total Users" value={stats?.total_users} sub={`${stats?.new_users_7d} this week`} color="bg-blue-500" />
              <StatCard icon={FiMessageSquare} label="Total Messages" value={stats?.total_messages} sub={`${stats?.messages_today} today`} color="bg-green-500" />
              <StatCard icon={FiGroups} label="Total Groups" value={stats?.total_groups} sub="active groups" color="bg-purple-500" />
              <StatCard icon={FiPhone} label="Total Calls" value={stats?.total_calls} sub={`${stats?.calls_today} today`} color="bg-orange-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-1">Active Users</h3>
                <p className="text-3xl font-bold text-[#008069]">{stats?.active_24h ?? '—'}</p>
                <p className="text-sm text-gray-500">in the last 24 hours</p>
              </div>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-1">New Users This Week</h3>
                <p className="text-3xl font-bold text-blue-600">{stats?.new_users_7d ?? '—'}</p>
                <p className="text-sm text-gray-500">registered in last 7 days</p>
              </div>
            </div>

            {/* Activity chart */}
            {activity.length > 0 && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h3 className="font-semibold text-gray-800 mb-4">Message Activity (Last 7 Days)</h3>
                <div className="flex items-end gap-2 h-32">
                  {activity.map((day, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <div className="w-full bg-[#25D366] rounded-t-lg transition-all" style={{ height: `${(day.messages / maxActivity) * 100}%`, minHeight: day.messages > 0 ? '4px' : '2px' }} />
                      <span className="text-[9px] text-gray-400 text-center">{day.date?.slice(5)}</span>
                      <span className="text-[9px] font-semibold text-gray-600">{day.messages}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Users ── */}
        {tab === 'users' && (
          <div>
            {/* Search + Filter */}
            <div className="flex gap-3 mb-4 flex-wrap">
              <div className="flex-1 min-w-[200px] relative">
                <FiSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={usersSearch}
                  onChange={e => setUsersSearch(e.target.value)}
                  placeholder="Search by name, phone, email..."
                  className="w-full pl-9 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
              <select
                value={usersFilter}
                onChange={e => setUsersFilter(e.target.value)}
                className="px-3 py-2.5 bg-white rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="all">All Users</option>
                <option value="active">Active (24h)</option>
                <option value="banned">Banned</option>
                <option value="admins">Admins</option>
              </select>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-700">{usersMeta.total} users total</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500">User</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 hidden md:table-cell">Email</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 hidden lg:table-cell">Joined</th>
                      <th className="text-center px-4 py-2.5 text-xs font-semibold text-gray-500 hidden md:table-cell">Messages</th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <UserRow
                        key={u.id}
                        user={u}
                        isMe={u.id === user?.id}
                        onBan={banUser}
                        onUnban={unbanUser}
                        onMakeAdmin={makeAdmin}
                        onRemoveAdmin={removeAdmin}
                        onDelete={deleteUser}
                      />
                    ))}
                    {users.length === 0 && (
                      <tr><td colSpan={5} className="text-center py-12 text-gray-400 text-sm">No users found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {/* Pagination */}
              {usersMeta.pages > 1 && (
                <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                  <button
                    onClick={() => setUsersMeta(m => ({ ...m, page: Math.max(1, m.page - 1) }))}
                    disabled={usersMeta.page <= 1}
                    className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 transition"
                  >
                    <FiChevronLeft size={18} />
                  </button>
                  <span className="text-sm text-gray-600">Page {usersMeta.page} of {usersMeta.pages}</span>
                  <button
                    onClick={() => setUsersMeta(m => ({ ...m, page: Math.min(m.pages, m.page + 1) }))}
                    disabled={usersMeta.page >= usersMeta.pages}
                    className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30 transition"
                  >
                    <FiChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Groups ── */}
        {tab === 'groups' && (
          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-700">{groupsMeta.total} groups total</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500">Group</th>
                      <th className="text-center px-4 py-2.5 text-xs font-semibold text-gray-500">Members</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 hidden lg:table-cell">Created</th>
                      <th className="px-4 py-2.5 text-xs font-semibold text-gray-500 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.map(g => (
                      <tr key={g.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-400 to-indigo-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                              {g.name?.[0]?.toUpperCase() || 'G'}
                            </div>
                            <div>
                              <p className="font-semibold text-sm text-gray-900">{g.name}</p>
                              {g.description && <p className="text-xs text-gray-500 truncate max-w-[200px]">{g.description}</p>}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center text-sm text-gray-700">{g.members_count}</td>
                        <td className="px-4 py-3 text-xs text-gray-500 hidden lg:table-cell">
                          {g.created_at ? format(new Date(g.created_at), 'MMM d, yyyy') : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => deleteGroup(g.id)}
                            className="p-1.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition">
                            <FiTrash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {groups.length === 0 && (
                      <tr><td colSpan={4} className="text-center py-12 text-gray-400 text-sm">No groups found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {groupsMeta.pages > 1 && (
                <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                  <button onClick={() => setGroupsMeta(m => ({ ...m, page: Math.max(1, m.page - 1) }))} disabled={groupsMeta.page <= 1} className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30">
                    <FiChevronLeft size={18} />
                  </button>
                  <span className="text-sm text-gray-600">Page {groupsMeta.page} of {groupsMeta.pages}</span>
                  <button onClick={() => setGroupsMeta(m => ({ ...m, page: Math.min(m.pages, m.page + 1) }))} disabled={groupsMeta.page >= groupsMeta.pages} className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30">
                    <FiChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Messages ── */}
        {tab === 'messages' && (
          <div>
            <div className="flex gap-3 mb-4">
              <div className="flex-1 relative">
                <FiSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={msgsSearch}
                  onChange={e => setMsgsSearch(e.target.value)}
                  placeholder="Search message content..."
                  className="w-full pl-9 pr-4 py-2.5 bg-white rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold text-gray-700">{messagesMeta.total} messages total</p>
              </div>
              <div className="divide-y divide-gray-50">
                {messages.map(m => (
                  <div key={m.id} className="px-4 py-3 hover:bg-gray-50 transition-colors flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                      {m.sender_name?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="font-semibold text-sm text-gray-900">{m.sender_name}</p>
                        <span className="text-gray-300">→</span>
                        <p className="text-sm text-gray-600">{m.receiver_id?.slice(0, 8)}</p>
                        <span className="text-xs text-gray-400 ml-auto">{m.created_at ? format(new Date(m.created_at), 'MMM d, HH:mm') : ''}</span>
                      </div>
                      {m.is_deleted_everyone
                        ? <p className="text-sm text-gray-400 italic">Message deleted</p>
                        : <p className="text-sm text-gray-700 truncate">{m.content || `[${m.media_type || 'media'}]`}</p>
                      }
                    </div>
                    <button onClick={() => removeMessage(m.id)} className="p-1.5 hover:bg-red-50 text-red-400 rounded-lg transition flex-shrink-0">
                      <FiTrash2 size={13} />
                    </button>
                  </div>
                ))}
                {messages.length === 0 && (
                  <div className="text-center py-12 text-gray-400 text-sm">No messages found</div>
                )}
              </div>
              {messagesMeta.pages > 1 && (
                <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                  <button onClick={() => setMessagesMeta(m => ({ ...m, page: Math.max(1, m.page - 1) }))} disabled={messagesMeta.page <= 1} className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30">
                    <FiChevronLeft size={18} />
                  </button>
                  <span className="text-sm text-gray-600">Page {messagesMeta.page} of {messagesMeta.pages}</span>
                  <button onClick={() => setMessagesMeta(m => ({ ...m, page: Math.min(m.pages, m.page + 1) }))} disabled={messagesMeta.page >= messagesMeta.pages} className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-30">
                    <FiChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Broadcast ── */}
        {tab === 'broadcast' && (
          <div className="max-w-xl mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-orange-100 rounded-xl flex items-center justify-center">
                  <FiRadio size={20} className="text-orange-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Broadcast Message</h3>
                  <p className="text-xs text-gray-500">Send a system message to all users</p>
                </div>
              </div>
              <textarea
                value={broadcastText}
                onChange={e => setBroadcastText(e.target.value)}
                placeholder="Type your broadcast message here..."
                className="w-full border border-gray-200 rounded-xl p-4 text-sm text-gray-700 resize-none focus:outline-none focus:ring-2 focus:ring-orange-400 min-h-[120px]"
                maxLength={500}
              />
              <div className="flex items-center justify-between mt-2">
                <span className="text-xs text-gray-400">{500 - broadcastText.length} characters left</span>
                <button
                  onClick={sendBroadcast}
                  disabled={!broadcastText.trim()}
                  className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-semibold disabled:opacity-40 transition"
                >
                  Send Broadcast
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default AdminPage;
