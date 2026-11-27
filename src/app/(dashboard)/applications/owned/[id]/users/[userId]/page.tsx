'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { getUserById } from '@/lib/api';
import type { User, ApiError } from '@/types';
import { ArrowLeft, User as UserIcon, Mail, Calendar, Loader2, UserX } from 'lucide-react';

/**
 * Detail user sebuah App milik org. Saldo & transaksi Piece (BP) dihapus
 * bersama sistem Piece (core-service-flag-removal-plan.md P5.5); data login
 * user ke App ini menyusul (lihat plan P5, fitur daftar user App).
 */
export default function UserDetailPage() {
  const params = useParams();
  const appId = params?.id as string;
  const userId = params?.userId as string;

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    const fetchUser = async () => {
      try {
        setLoading(true);
        setError(null);
        setUser(await getUserById(userId));
      } catch (err) {
        const apiError = err as ApiError;
        setError(apiError.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [userId]);

  const formatDate = (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--text-secondary)]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link
        href={`/applications/owned/${appId}`}
        className="inline-flex items-center text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to App
      </Link>

      {/* Error Notification */}
      {(error || !user) && (
        <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0">
              <UserX className="h-5 w-5 text-amber-500" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-medium text-amber-600 dark:text-amber-400 mb-1">
                User Not Found
              </h3>
              <p className="text-sm text-[var(--text-secondary)]">
                {error || 'The user you are looking for could not be found.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-start gap-6">
          {/* Avatar */}
          <div className="flex-shrink-0">
            {!user ? (
              <div className="h-20 w-20 flex items-center justify-center rounded-full bg-gray-500/10 text-gray-400">
                <UserX className="h-10 w-10" />
              </div>
            ) : user.profilePicture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.profilePicture}
                alt={user.name || user.email}
                className="h-20 w-20 rounded-full object-cover"
              />
            ) : (
              <div className="h-20 w-20 flex items-center justify-center rounded-full bg-[var(--action-primary)]/10 text-[var(--action-primary)]">
                <UserIcon className="h-10 w-10" />
              </div>
            )}
          </div>

          {/* User Info */}
          <div className="flex-1 min-w-0">
            {!user ? (
              <>
                <h1 className="text-2xl font-bold text-[var(--text-secondary)] mb-2">
                  User Information
                </h1>
                <div className="text-sm text-[var(--text-muted)]">
                  User details are not available
                </div>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">
                  {user.name || user.username || user.email}
                </h1>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-[var(--text-secondary)]" />
                    <span className="text-[var(--text-secondary)]">{user.email}</span>
                  </div>
                  {user.username && (
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--text-secondary)]">Username:</span>
                      <span className="text-[var(--text-primary)] font-mono">{user.username}</span>
                    </div>
                  )}
                  {user.createdAt && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-[var(--text-secondary)]" />
                      <span className="text-[var(--text-secondary)]">
                        Joined {formatDate(user.createdAt)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        user.emailVerified
                          ? 'bg-green-500/10 text-green-600'
                          : 'bg-gray-500/10 text-gray-600'
                      }`}
                    >
                      {user.emailVerified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
