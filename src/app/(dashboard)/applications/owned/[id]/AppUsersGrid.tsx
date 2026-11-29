'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Users, User as UserIcon } from 'lucide-react';
import DataGrid, { GridColumn, FilterField } from '@/components/DataGrid';
import { getAppUsers } from '@/lib/api';
import type { AppUser, AppUserStatus } from '@/types';

interface AppUsersGridProps {
  appId: string;
}

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

/**
 * Tab "Users" App owned: user yang pernah login ke App lewat OAuth
 * (bagdja-auth GET /auth/client-apps/:id/users), login terakhir terbaru.
 */
export default function AppUsersGrid({ appId }: AppUsersGridProps) {
  const router = useRouter();

  const fetchData = useCallback(
    async (params: {
      page: number;
      size: number;
      search?: string;
      filter?: Record<string, string>;
    }) => {
      const status = params.filter?.status as AppUserStatus | undefined;
      const res = await getAppUsers(appId, {
        page: params.page,
        limit: params.size,
        search: params.search,
        status: status || undefined,
      });
      const limit = res.limit || params.size;
      return {
        data: res.data,
        meta: {
          currentPage: res.page,
          itemsPerPage: limit,
          totalItems: res.total,
          totalPages: Math.max(1, Math.ceil(res.total / limit)),
        },
      };
    },
    [appId],
  );

  const columns: GridColumn[] = [
    {
      key: 'name',
      label: 'User',
      render: (_: unknown, row: AppUser) => (
        <div className="flex items-center gap-3 min-w-0">
          {row.profilePicture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={row.profilePicture}
              alt=""
              className="h-8 w-8 flex-shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="h-8 w-8 flex-shrink-0 flex items-center justify-center rounded-full bg-[var(--action-primary)]/10 text-[var(--action-primary)]">
              <UserIcon className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-sm font-medium text-[var(--text-primary)] truncate">
              {row.name || row.username}
            </div>
            <div className="text-xs text-[var(--text-secondary)] truncate">
              {row.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'lastLoginAt',
      label: 'Login terakhir',
      render: (val: string) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDateTime(val)}
        </span>
      ),
    },
    {
      key: 'firstLoginAt',
      label: 'Login pertama',
      render: (val: string) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDateTime(val)}
        </span>
      ),
    },
    {
      key: 'loginCount',
      label: 'Jumlah login',
      render: (val: number) => (
        <span className="text-sm text-[var(--text-primary)] tabular-nums">
          {val.toLocaleString()}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val: AppUserStatus) => (
        <span
          className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${
            val === 'Active'
              ? 'bg-green-500/10 text-green-600'
              : 'bg-gray-500/10 text-gray-600'
          }`}
          title={
            val === 'Active'
              ? 'Login dalam 30 hari terakhir'
              : 'Tidak login lebih dari 30 hari'
          }
        >
          {val}
        </span>
      ),
    },
  ];

  const filterFields: FilterField[] = [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Active (login ≤ 30 hari)', value: 'Active' },
        { label: 'Inactive (> 30 hari)', value: 'Inactive' },
      ],
    },
  ];

  return (
    <DataGrid
      title="Users"
      description="User yang pernah login ke aplikasi ini lewat Bagdja Login"
      columns={columns}
      fetchData={fetchData}
      filterFields={filterFields}
      defaultSort="lastLoginAt:desc"
      fullHeight
      onRowClick={(row: AppUser) =>
        router.push(`/applications/owned/${appId}/users/${row.id}`)
      }
      emptyState={{
        title: 'Belum ada user',
        description:
          'User akan muncul di sini setelah login ke aplikasi ini lewat Bagdja Login.',
        icon: <Users className="h-10 w-10" />,
      }}
    />
  );
}
