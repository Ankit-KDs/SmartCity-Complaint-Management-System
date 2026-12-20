import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Pencil, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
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
import { Tabs } from '../components/Tabs';
import { useAuth } from '../hooks/useAuth';
import { ROLE_LABELS } from '../utils/roles';
import {
  extractApiErrorMessage,
  extractFieldErrors,
  isValidEmail,
  isValidPassword,
  isValidPhone,
} from '../utils/validators';

const MANAGE_TABS = [
  { value: 'departments', label: 'Departments' },
  { value: 'categories', label: 'Categories' },
  { value: 'users', label: 'Users' },
];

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

const INITIAL_USER_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'OFFICER',
  stateId: '',
  departmentId: '',
};

export function AdminManagePage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('departments');

  // Departments state
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptName, setDeptName] = useState('');
  const [deptError, setDeptError] = useState('');
  const [savingDept, setSavingDept] = useState(false);
  const [deleteDeptTarget, setDeleteDeptTarget] = useState(null);
  const [deletingDept, setDeletingDept] = useState(false);

  // Categories state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', departmentId: '', slaHours: '24' });
  const [catErrors, setCatErrors] = useState({});
  const [savingCat, setSavingCat] = useState(false);
  const [deleteCatTarget, setDeleteCatTarget] = useState(null);
  const [deletingCat, setDeletingCat] = useState(false);

  // Users state
  const [userPage, setUserPage] = useState(0);
  const [userRole, setUserRole] = useState('');
  const [userStateId, setUserStateId] = useState('');
  const [userKeyword, setUserKeyword] = useState('');
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [userForm, setUserForm] = useState(INITIAL_USER_FORM);
  const [userErrors, setUserErrors] = useState({});
  const [savingUser, setSavingUser] = useState(false);
  const [toggleUserTarget, setToggleUserTarget] = useState(null);
  const [togglingUser, setTogglingUser] = useState(false);

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: lookupApi.getDepartments,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: lookupApi.getCategories,
  });

  const statesQuery = useQuery({
    queryKey: ['states'],
    queryFn: lookupApi.getStates,
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users', userPage, userRole, userStateId, userKeyword],
    queryFn: () =>
      adminApi.getUsers({
        page: userPage,
        size: 10,
        role: userRole || undefined,
        stateId: userStateId ? Number(userStateId) : undefined,
        keyword: userKeyword.trim() || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const departmentOptions = useMemo(
    () => (departmentsQuery.data || []).map((d) => ({ value: String(d.id), label: d.name })),
    [departmentsQuery.data]
  );

  const stateOptions = useMemo(
    () => (statesQuery.data || []).map((s) => ({ value: String(s.id), label: s.name })),
    [statesQuery.data]
  );

  // Department handlers
  function openCreateDept() {
    setEditingDept(null);
    setDeptName('');
    setDeptError('');
    setDeptModalOpen(true);
  }

  function openEditDept(dept) {
    setEditingDept(dept);
    setDeptName(dept.name);
    setDeptError('');
    setDeptModalOpen(true);
  }

  async function handleSaveDept(e) {
    e.preventDefault();
    const trimmed = deptName.trim();
    if (!trimmed) {
      setDeptError('Department name is required');
      return;
    }

    setDeptError('');
    setSavingDept(true);
    try {
      if (editingDept) {
        await adminApi.updateDepartment(editingDept.id, { name: trimmed });
        toast.success('Department updated');
      } else {
        await adminApi.createDepartment({ name: trimmed });
        toast.success('Department created');
      }
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setDeptModalOpen(false);
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      setDeptError(
        fieldErrors.name || extractApiErrorMessage(err, 'Unable to save department')
      );
    } finally {
      setSavingDept(false);
    }
  }

  async function handleConfirmDeleteDept() {
    if (!deleteDeptTarget) return;
    setDeletingDept(true);
    try {
      await adminApi.deleteDepartment(deleteDeptTarget.id);
      toast.success('Department deleted');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setDeleteDeptTarget(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Cannot delete department'));
      setDeleteDeptTarget(null);
    } finally {
      setDeletingDept(false);
    }
  }

  // Category handlers
  function openCreateCat() {
    setEditingCat(null);
    setCatForm({ name: '', departmentId: '', slaHours: '24' });
    setCatErrors({});
    setCatModalOpen(true);
  }

  function openEditCat(cat) {
    const matchedDept = (departmentsQuery.data || []).find(
      (d) => d.name === cat.departmentName
    );
    setEditingCat(cat);
    setCatForm({
      name: cat.name,
      departmentId: matchedDept ? String(matchedDept.id) : '',
      slaHours: String(cat.slaHours),
    });
    setCatErrors({});
    setCatModalOpen(true);
  }

  async function handleSaveCat(e) {
    e.preventDefault();
    const next = {};
    if (!catForm.name.trim()) next.name = 'Category name is required';
    if (!catForm.departmentId) next.departmentId = 'Department is required';
    const sla = Number(catForm.slaHours);
    if (!Number.isInteger(sla) || sla < 1 || sla > 720) {
      next.slaHours = 'SLA hours must be between 1 and 720';
    }
    if (Object.keys(next).length > 0) {
      setCatErrors(next);
      return;
    }

    setCatErrors({});
    setSavingCat(true);
    try {
      const payload = {
        name: catForm.name.trim(),
        departmentId: Number(catForm.departmentId),
        slaHours: sla,
      };
      if (editingCat) {
        await adminApi.updateCategory(editingCat.id, payload);
        toast.success('Category updated');
      } else {
        await adminApi.createCategory(payload);
        toast.success('Category created');
      }
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setCatModalOpen(false);
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setCatErrors(fieldErrors);
      } else {
        toast.error(extractApiErrorMessage(err, 'Unable to save category'));
      }
    } finally {
      setSavingCat(false);
    }
  }

  async function handleConfirmDeleteCat() {
    if (!deleteCatTarget) return;
    setDeletingCat(true);
    try {
      await adminApi.deleteCategory(deleteCatTarget.id);
      toast.success('Category deleted');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setDeleteCatTarget(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Cannot delete category'));
      setDeleteCatTarget(null);
    } finally {
      setDeletingCat(false);
    }
  }

  // User handlers
  function validateUserForm() {
    const next = {};
    if (!userForm.name.trim()) next.name = 'Name is required';
    if (!isValidEmail(userForm.email)) next.email = 'Invalid email format';
    if (!isValidPhone(userForm.phone)) next.phone = 'Phone must be 10 digits';
    if (!isValidPassword(userForm.password)) {
      next.password = 'At least 8 characters with a letter and a number';
    }
    if (!userForm.stateId) next.stateId = 'State is required';
    if (userForm.role === 'OFFICER' && !userForm.departmentId) {
      next.departmentId = 'Department is required for Officer';
    }
    return next;
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    const clientErrors = validateUserForm();
    if (Object.keys(clientErrors).length > 0) {
      setUserErrors(clientErrors);
      return;
    }

    setUserErrors({});
    setSavingUser(true);
    try {
      await adminApi.createUser({
        name: userForm.name.trim(),
        email: userForm.email.trim(),
        phone: userForm.phone.trim(),
        password: userForm.password,
        role: userForm.role,
        stateId: Number(userForm.stateId),
        departmentId: userForm.role === 'OFFICER' ? Number(userForm.departmentId) : null,
      });
      toast.success('User created');
      setUserModalOpen(false);
      setUserForm(INITIAL_USER_FORM);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-officer-performance'] });
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setUserErrors(fieldErrors);
      }
      toast.error(extractApiErrorMessage(err, 'Unable to create user'));
    } finally {
      setSavingUser(false);
    }
  }

  async function handleConfirmToggleUser() {
    if (!toggleUserTarget) return;
    setTogglingUser(true);
    try {
      await adminApi.updateUserEnabled(toggleUserTarget.id, {
        enabled: !toggleUserTarget.enabled,
      });
      toast.success(
        `${toggleUserTarget.name} ${toggleUserTarget.enabled ? 'disabled' : 'enabled'}`
      );
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-officer-performance'] });
      setToggleUserTarget(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Unable to update user status'));
      setToggleUserTarget(null);
    } finally {
      setTogglingUser(false);
    }
  }

  const deptColumns = [
    {
      key: 'id',
      header: 'ID',
      render: (row) => <span className="font-mono text-xs text-slate-500">#{row.id}</span>,
    },
    {
      key: 'name',
      header: 'Department name',
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => openEditDept(row)}>
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="danger"
            onClick={() => setDeleteDeptTarget(row)}
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];

  const catColumns = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
    },
    { key: 'departmentName', header: 'Department' },
    {
      key: 'slaHours',
      header: 'SLA hours',
      render: (row) => <span>{row.slaHours} hours</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => openEditCat(row)}>
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="danger"
            onClick={() => setDeleteCatTarget(row)}
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];

  const userColumns = [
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
            onClick={() => setToggleUserTarget(row)}
          >
            {row.enabled ? 'Disable' : 'Enable'}
          </Button>
        );
      },
    },
  ];

  const hasUserFilters = Boolean(userKeyword.trim() || userRole || userStateId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage"
        subtitle="Configure departments, complaint categories, and staff user accounts."
        actions={
          activeTab === 'departments' ? (
            <Button type="button" variant="accent" onClick={openCreateDept}>
              <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <span>Add department</span>
            </Button>
          ) : activeTab === 'categories' ? (
            <Button type="button" variant="accent" onClick={openCreateCat}>
              <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <span>Add category</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="accent"
              onClick={() => {
                setUserForm(INITIAL_USER_FORM);
                setUserErrors({});
                setUserModalOpen(true);
              }}
            >
              <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <span>Add user</span>
            </Button>
          )
        }
      />

      <Card bodyClassName="p-0">
        <div className="px-4 pt-3 sm:px-6">
          <Tabs tabs={MANAGE_TABS} activeTab={activeTab} onChange={setActiveTab} />
        </div>

        {activeTab === 'departments' && (
          departmentsQuery.isError ? (
            <div className="p-8 text-center">
              <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
              <p className="mt-2 text-sm text-slate-700">
                {extractApiErrorMessage(departmentsQuery.error, 'Unable to load departments')}
              </p>
              <div className="mt-4">
                <Button type="button" variant="secondary" onClick={() => departmentsQuery.refetch()}>
                  <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                  <span>Retry</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-4 md:p-0">
              <DataTable
                columns={deptColumns}
                data={departmentsQuery.data || []}
                loading={departmentsQuery.isLoading}
                emptyTitle="No departments"
                emptyText="Add a municipal department to get started."
              />
            </div>
          )
        )}

        {activeTab === 'categories' && (
          categoriesQuery.isError ? (
            <div className="p-8 text-center">
              <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
              <p className="mt-2 text-sm text-slate-700">
                {extractApiErrorMessage(categoriesQuery.error, 'Unable to load categories')}
              </p>
              <div className="mt-4">
                <Button type="button" variant="secondary" onClick={() => categoriesQuery.refetch()}>
                  <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                  <span>Retry</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-4 md:p-0">
              <DataTable
                columns={catColumns}
                data={categoriesQuery.data || []}
                loading={categoriesQuery.isLoading}
                emptyTitle="No categories"
                emptyText="Add a complaint category with department routing and SLA hours."
              />
            </div>
          )
        )}

        {activeTab === 'users' && (
          <>
            <div className="flex flex-col gap-3 border-b border-bordergray p-4 sm:flex-row sm:items-center">
              <div className="flex-1">
                <Input
                  icon={Search}
                  aria-label="Search users"
                  placeholder="Search by name or email..."
                  value={userKeyword}
                  onChange={(e) => {
                    setUserKeyword(e.target.value);
                    setUserPage(0);
                  }}
                />
              </div>
              <div className="w-full sm:w-44">
                <Select
                  aria-label="Filter by role"
                  placeholder="All roles"
                  options={ROLE_FILTER_OPTIONS}
                  value={userRole}
                  onChange={(e) => {
                    setUserRole(e.target.value);
                    setUserPage(0);
                  }}
                />
              </div>
              <div className="w-full sm:w-44">
                <Select
                  aria-label="Filter by state"
                  placeholder="All states"
                  options={stateOptions}
                  value={userStateId}
                  onChange={(e) => {
                    setUserStateId(e.target.value);
                    setUserPage(0);
                  }}
                />
              </div>
              {hasUserFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setUserKeyword('');
                    setUserRole('');
                    setUserStateId('');
                    setUserPage(0);
                  }}
                >
                  <X className="h-4 w-4" strokeWidth={1.75} />
                  <span>Clear</span>
                </Button>
              )}
            </div>

            {usersQuery.isError ? (
              <div className="p-8 text-center">
                <AlertCircle className="mx-auto h-7 w-7 text-red-600" strokeWidth={1.75} />
                <p className="mt-2 text-sm text-slate-700">
                  {extractApiErrorMessage(usersQuery.error, 'Unable to load users')}
                </p>
                <div className="mt-4">
                  <Button type="button" variant="secondary" onClick={() => usersQuery.refetch()}>
                    <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
                    <span>Retry</span>
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="p-4 md:p-0">
                  <DataTable
                    columns={userColumns}
                    data={usersQuery.data?.content || []}
                    loading={usersQuery.isLoading}
                    emptyTitle="No users found"
                    emptyText="No users match the selected filters."
                  />
                </div>

                <Pagination
                  page={usersQuery.data?.page ?? userPage}
                  totalPages={usersQuery.data?.totalPages ?? 0}
                  totalElements={usersQuery.data?.totalElements ?? 0}
                  onPageChange={setUserPage}
                />
              </>
            )}
          </>
        )}
      </Card>

      {/* Department Create/Edit Modal */}
      <Modal
        open={deptModalOpen}
        onClose={() => setDeptModalOpen(false)}
        title={editingDept ? 'Edit department' : 'Add department'}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setDeptModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="manage-dept-form" variant="accent" loading={savingDept}>
              {editingDept ? 'Save changes' : 'Create'}
            </Button>
          </>
        }
      >
        <form id="manage-dept-form" onSubmit={handleSaveDept}>
          <Input
            label="Department name"
            maxLength={100}
            value={deptName}
            onChange={(e) => {
              setDeptName(e.target.value);
              if (deptError) setDeptError('');
            }}
            error={deptError}
          />
        </form>
      </Modal>

      {/* Department Delete Confirm Modal */}
      <Modal
        open={Boolean(deleteDeptTarget)}
        onClose={() => setDeleteDeptTarget(null)}
        title="Delete department"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setDeleteDeptTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={deletingDept}
              onClick={handleConfirmDeleteDept}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-700">
          Are you sure you want to delete{' '}
          <strong className="font-semibold text-slate-900">{deleteDeptTarget?.name}</strong>?
          Departments with assigned categories, officers, or complaints cannot be deleted.
        </p>
      </Modal>

      {/* Category Create/Edit Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit category' : 'Add category'}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setCatModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="manage-cat-form" variant="accent" loading={savingCat}>
              {editingCat ? 'Save changes' : 'Create'}
            </Button>
          </>
        }
      >
        <form id="manage-cat-form" onSubmit={handleSaveCat} className="space-y-4">
          <Input
            label="Category name"
            maxLength={100}
            value={catForm.name}
            onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
            error={catErrors.name}
          />
          <Select
            label="Department"
            options={departmentOptions}
            value={catForm.departmentId}
            onChange={(e) => setCatForm((p) => ({ ...p, departmentId: e.target.value }))}
            error={catErrors.departmentId}
          />
          <Input
            label="SLA hours (1-720)"
            type="number"
            min={1}
            max={720}
            value={catForm.slaHours}
            onChange={(e) => setCatForm((p) => ({ ...p, slaHours: e.target.value }))}
            error={catErrors.slaHours}
          />
        </form>
      </Modal>

      {/* Category Delete Confirm Modal */}
      <Modal
        open={Boolean(deleteCatTarget)}
        onClose={() => setDeleteCatTarget(null)}
        title="Delete category"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setDeleteCatTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={deletingCat}
              onClick={handleConfirmDeleteCat}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-700">
          Are you sure you want to delete{' '}
          <strong className="font-semibold text-slate-900">{deleteCatTarget?.name}</strong>?
          Categories in use by existing complaints cannot be deleted.
        </p>
      </Modal>

      {/* Add User Modal */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title="Add user"
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setUserModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="manage-user-form" variant="accent" loading={savingUser}>
              Create user
            </Button>
          </>
        }
      >
        <form id="manage-user-form" onSubmit={handleCreateUser} className="space-y-4">
          <Input
            label="Full name"
            value={userForm.name}
            onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))}
            error={userErrors.name}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Email"
              type="email"
              value={userForm.email}
              onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
              error={userErrors.email}
            />
            <Input
              label="Phone (10 digits)"
              value={userForm.phone}
              onChange={(e) => setUserForm((p) => ({ ...p, phone: e.target.value }))}
              error={userErrors.phone}
            />
          </div>
          <Input
            label="Password"
            type="password"
            value={userForm.password}
            onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
            error={userErrors.password}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Role"
              options={CREATE_ROLE_OPTIONS}
              value={userForm.role}
              onChange={(e) =>
                setUserForm((p) => ({
                  ...p,
                  role: e.target.value,
                  departmentId: e.target.value === 'OFFICER' ? p.departmentId : '',
                }))
              }
              error={userErrors.role}
            />
            <Select
              label="State"
              options={stateOptions}
              value={userForm.stateId}
              onChange={(e) => setUserForm((p) => ({ ...p, stateId: e.target.value }))}
              error={userErrors.stateId}
            />
          </div>
          {userForm.role === 'OFFICER' && (
            <Select
              label="Department"
              options={departmentOptions}
              value={userForm.departmentId}
              onChange={(e) => setUserForm((p) => ({ ...p, departmentId: e.target.value }))}
              error={userErrors.departmentId}
            />
          )}
        </form>
      </Modal>

      {/* Enable / Disable User Confirm Modal */}
      <Modal
        open={Boolean(toggleUserTarget)}
        onClose={() => setToggleUserTarget(null)}
        title={toggleUserTarget?.enabled ? 'Disable user account' : 'Enable user account'}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setToggleUserTarget(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={toggleUserTarget?.enabled ? 'danger' : 'primary'}
              loading={togglingUser}
              onClick={handleConfirmToggleUser}
            >
              {toggleUserTarget?.enabled ? 'Confirm disable' : 'Confirm enable'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-700">
          {toggleUserTarget?.enabled
            ? `Disable ${toggleUserTarget?.name} (${toggleUserTarget?.email})? They will no longer be able to log in or access the API.`
            : `Re-enable ${toggleUserTarget?.name} (${toggleUserTarget?.email})?`}
        </p>
      </Modal>
    </div>
  );
}
