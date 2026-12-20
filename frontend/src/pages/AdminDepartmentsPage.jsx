import { useState } from 'react';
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
import { extractApiErrorMessage, extractFieldErrors } from '../utils/validators';

export function AdminDepartmentsPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: lookupApi.getDepartments,
  });

  function openCreate() {
    setEditing(null);
    setName('');
    setError('');
    setModalOpen(true);
  }

  function openEdit(dept) {
    setEditing(dept);
    setName(dept.name);
    setError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Department name is required');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      if (editing) {
        await adminApi.updateDepartment(editing.id, { name: trimmed });
        toast.success('Department updated');
      } else {
        await adminApi.createDepartment({ name: trimmed });
        toast.success('Department created');
      }
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setModalOpen(false);
    } catch (err) {
      const fieldErrors = extractFieldErrors(err);
      setError(
        fieldErrors.name || extractApiErrorMessage(err, 'Unable to save department')
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(dept) {
    setDeletingId(dept.id);
    try {
      await adminApi.deleteDepartment(dept.id);
      toast.success('Department deleted');
      queryClient.invalidateQueries({ queryKey: ['departments'] });
    } catch (err) {
      toast.error(extractApiErrorMessage(err, 'Cannot delete department'));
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
      header: 'Department name',
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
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
        title="Departments"
        subtitle="Manage municipal service departments."
        actions={
          <Button type="button" variant="accent" onClick={openCreate}>
            <Plus className="h-[18px] w-[18px]" strokeWidth={1.75} />
            <span>Add department</span>
          </Button>
        }
      />

      <Card bodyClassName="p-0">
        <div className="p-4 sm:p-0">
          <DataTable
            columns={columns}
            data={departmentsQuery.data || []}
            loading={departmentsQuery.isLoading}
            emptyTitle="No departments"
            emptyText="Create a department to organize complaint categories."
          />
        </div>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit department' : 'Add department'}
        footer={
          <>
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="department-form" variant="accent" loading={submitting}>
              {editing ? 'Save changes' : 'Create'}
            </Button>
          </>
        }
      >
        <form id="department-form" onSubmit={handleSave}>
          <Input
            label="Department name"
            maxLength={100}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            error={error}
          />
        </form>
      </Modal>
    </div>
  );
}
