import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import { lookupApi } from '../api/lookupApi';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { Input } from '../components/Input';
import { Modal } from '../components/Modal';
import { PageHeader } from '../components/PageHeader';
import { Select } from '../components/Select';
import { extractApiErrorMessage, extractFieldErrors } from '../utils/validators';

export function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', departmentId: '', slaHours: '24' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: lookupApi.getCategories,
  });

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: lookupApi.getDepartments,
  });

  const departmentOptions = useMemo(
    () =>
      (departmentsQuery.data || []).map((d) => ({
        value: String(d.id),
        label: d.name,
      })),
    [departmentsQuery.data]
  );

  function openCreate() {
    setEditing(null);
    setForm({ name: '', departmentId: '', slaHours: '24' });
    setErrors({});
    setModalOpen(true);
  }

  function openEdit(cat) {
    const matchedDept = (departmentsQuery.data || []).find(
      (d) => d.name === cat.departmentName
    );
    setEditing(cat);
    setForm({
      name: cat.name,
      departmentId: matchedDept ? String(matchedDept.id) : '',
      slaHours: String(cat.slaHours),
    });
    setErrors({});
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Category name is required';
    if (!form.departmentId) nextErrors.departmentId = 'Department is required';
    const sla = Number(form.slaHours);
    if (!Number.isInteger(sla) || sla < 1 || sla > 720) {
      nextErrors.slaHours = 'SLA hours must be between 1 and 720';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        departmentId: Number(form.departmentId),
        slaHours: sla,
      };
      if (editing) {
        await adminApi.updateCategory(editing.id, payload);
        toast.success('Category updated');
      } else {
        await adminApi.createCategory(payload);
        toast.success('Category created');
      }
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setModalOpen(false);
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else {
        toast.error(extractApiErrorMessage(err, 'Unable to save category'));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(cat) {
    setDeletingId(cat.id);
    try {
      await adminApi.deleteCategory(cat.id);
      toast.success('Category deleted');
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Cannot delete category'));
    } finally {
      setDeletingId(null);
    }
  }

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (row) => <span className="font-mono text-xs text-slate-500">#{row.id}</span>,
    },
    {
      key: 'name',
      header: 'Category name',
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
    },
    { key: 'departmentName', header: 'Department' },
    {
      key: 'slaHours',
      header: 'SLA window',
      render: (row) => <span>{row.slaHours} hours</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => openEdit(row)}>
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Edit</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="danger"
            loading={deletingId === row.id}
            onClick={() => handleDelete(row)}
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Delete</span>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        subtitle="Manage complaint categories, owning departments, and SLA hours."
        actions={
          <Button type="button" variant="accent" onClick={openCreate}>
            <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span>Add category</span>
          </Button>
        }
      />

      <Card bodyClassName="p-0">
        <div className="p-4 sm:p-0">
          <DataTable
            columns={columns}
            data={categoriesQuery.data || []}
            loading={categoriesQuery.isLoading}
            emptyTitle="No categories"
            emptyText="Create a complaint category with an SLA window."
          />
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit category' : 'Add category'}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" variant="accent" loading={submitting}>
              {editing ? 'Save changes' : 'Create'}
            </Button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSave} className="space-y-4">
          <Input
            label="Category name"
            maxLength={100}
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            error={errors.name}
          />
          <Select
            label="Department"
            options={departmentOptions}
            value={form.departmentId}
            onChange={(e) => setForm((p) => ({ ...p, departmentId: e.target.value }))}
            error={errors.departmentId}
          />
          <Input
            label="SLA hours (1-720)"
            type="number"
            min={1}
            max={720}
            value={form.slaHours}
            onChange={(e) => setForm((p) => ({ ...p, slaHours: e.target.value }))}
            error={errors.slaHours}
          />
        </form>
      </Modal>
    </div>
  );
}
