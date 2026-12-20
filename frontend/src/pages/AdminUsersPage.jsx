import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { Select } from '../components/Select';
import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS } from '../utils/roles';
import {
  extractApiErrorMessage,
  extractFieldErrors,
  isValidEmail,
  isValidPassword,
  isValidPhone,
} from '../utils/validators';

const ROLE_FILTER_OPTIONS = [
  { value: 'CITIZEN', label: 'Citizen' },
  { value: 'OFFICER', label: 'Officer' },
  { value: 'STATE_ADMIN', label: 'State Admin' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
];

const CREATE_ROLE_OPTIONS = [
  { value: 'OFFICER', label: 'Officer' },
  { value: 'STATE_ADMIN', label: 'State Admin' },
];

const INITIAL_CREATE_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'OFFICER',
  stateId: '',
  departmentId: '',
};

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(0);
  const [role, setRole] = useState('');
  const [stateId, setStateId] = useState('');
  const [keyword, setKeyword] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_CREATE_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const statesQuery = useQuery({
    queryKey: ['states'],
    queryFn: lookupApi.getStates,
  });

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: lookupApi.getDepartments,
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users', page, role, stateId, keyword],
    queryFn: () =>
      adminApi.getUsers({
        page,
        size: 10,
        role: role || undefined,
        stateId: stateId ? Number(stateId) : undefined,
        keyword: keyword.trim() || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const stateOptions = useMemo(
    () => (statesQuery.data || []).map((s) => ({ value: String(s.id), label: s.name })),
    [statesQuery.data]
  );

  const departmentOptions = useMemo(
    () => (departmentsQuery.data || []).map((d) => ({ value: String(d.id), label: d.name })),
    [departmentsQuery.data]
  );

  async function handleToggleEnabled(targetUser) {
    setTogglingId(targetUser.id);
    try {
      await adminApi.updateUserEnabled(targetUser.id, { enabled: !targetUser.enabled });
      toast.success(
        `${targetUser.name} ${targetUser.enabled ? 'disabled' : 'enabled'}`
      );
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-officers'] });
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Unable to update account status'));
    } finally {
      setTogglingId(null);
    }
  }

  function validateCreate() {
    const next = {};
    if (!form.name.trim()) next.name = 'Name is required';
    if (!isValidEmail(form.email)) next.email = 'Invalid email format';
    if (!isValidPhone(form.phone)) next.phone = 'Phone must be 10 digits';
    if (!isValidPassword(form.password)) {
      next.password = 'At least 8 chars with a letter and a number';
    }
    if (!form.stateId) next.stateId = 'State is required';
    if (form.role === 'OFFICER' && !form.departmentId) {
      next.departmentId = 'Department is required for Officer';
    }
    return next;
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    const clientErrors = validateCreate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await adminApi.createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
        stateId: Number(form.stateId),
        departmentId: form.role === 'OFFICER' ? Number(form.departmentId) : null,
      });
      toast.success('User provisioned');
      setCreateOpen(false);
      setForm(INITIAL_CREATE_FORM);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-officers'] });
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      toast.error(extractApiErrorMessage(err, 'Unable to create user'));
    } finally {
      setSubmitting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="text-[13px] text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => (
        <span className="rounded-full border border-bordergray bg-canvas px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {ROLE_LABELS[row.role] || row.role}
        </span>
      ),
    },
    {
      key: 'scope',
      header: 'State / Department',
      render: (row) => (
        <span className="text-[13px] text-slate-600">
          {row.stateName || 'All states'}
          {row.departmentName ? ` · ${row.departmentName}` : ''}
        </span>
      ),
    },
    {
      key: 'enabled',
      header: 'Status',
      render: (row) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
            row.enabled
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              row.enabled ? 'bg-emerald-600' : 'bg-red-600'
            }`}
          />
          <span>{row.enabled ? 'Active' : 'Disabled'}</span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => {
        const isSelf = currentUser?.id === row.id;
        return (
          <Button
            type="button"
            size="sm"
            variant={row.enabled ? 'secondary' : 'primary'}
            disabled={isSelf}
            loading={togglingId === row.id}
            onClick={() => handleToggleEnabled(row)}
          >
            {row.enabled ? 'Disable' : 'Enable'}
          </Button>
        );
      },
    },
  ];

  const hasFilters = Boolean(keyword.trim() || role || stateId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        subtitle="Provision Officer and State Admin accounts and manage account access."
        actions={
          <Button
            type="button"
            variant="accent"
            onClick={() => {
              setForm(INITIAL_CREATE_FORM);
              setErrors({});
              setCreateOpen(true);
            }}
          >
            <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span>Add staff user</span>
          </Button>
        }
      />

      <Card bodyClassName="p-0">
        <div className="flex flex-col gap-3 border-b border-bordergray p-4 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Input
              icon={Search}
              aria-label="Search users"
              placeholder="Search by name or email..."
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              aria-label="Filter by role"
              placeholder="All roles"
              options={ROLE_FILTER_OPTIONS}
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              aria-label="Filter by state"
              placeholder="All states"
              options={stateOptions}
              value={stateId}
              onChange={(e) => {
                setStateId(e.target.value);
                setPage(0);
              }}
            />
          </div>
          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setKeyword('');
                setRole('');
                setStateId('');
                setPage(0);
              }}
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
              <span>Clear</span>
            </Button>
          )}
        </div>

        <div className="p-4 sm:p-0">
          <DataTable
            columns={columns}
            data={usersQuery.data?.content || []}
            loading={usersQuery.isLoading}
            emptyTitle="No users found"
            emptyText="Try clearing filters or creating a new staff account."
          />
        </div>

        <Pagination
          page={usersQuery.data?.page ?? page}
          totalPages={usersQuery.data?.totalPages ?? 0}
          totalElements={usersQuery.data?.totalElements ?? 0}
          onPageChange={setPage}
        />
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Provision staff user"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-user-form" variant="accent" loading={submitting}>
              Create user
            </Button>
          </>
        }
      >
        <form id="create-user-form" onSubmit={handleCreateSubmit} className="space-y-4">
          <Input
            label="Full name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            error={errors.name}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              error={errors.email}
            />
            <Input
              label="Phone (10 digits)"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              error={errors.phone}
            />
          </div>
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            error={errors.password}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Role"
              options={CREATE_ROLE_OPTIONS}
              value={form.role}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  role: e.target.value,
                  departmentId: e.target.value === 'OFFICER' ? p.departmentId : '',
                }))
              }
              error={errors.role}
            />
            <Select
              label="State"
              options={stateOptions}
              value={form.stateId}
              onChange={(e) => setForm((p) => ({ ...p, stateId: e.target.value }))}
              error={errors.stateId}
            />
          </div>
          {form.role === 'OFFICER' && (
            <Select
              label="Department"
              options={departmentOptions}
              value={form.departmentId}
              onChange={(e) => setForm((p) => ({ ...p, departmentId: e.target.value }))}
              error={errors.departmentId}
            />
          )}
        </form>
      </Modal>
    </div>
  );
}
