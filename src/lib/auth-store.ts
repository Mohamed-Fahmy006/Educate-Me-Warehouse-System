import type { UserProfile } from '@/types/database';

export interface StoredAccount {
  profile: UserProfile;
  passwordHash: string | null; // SHA-256 hex digest; null until employee sets password
}

export const BASELINE_ACCOUNTS: StoredAccount[] = [
  {
    profile: {
      id: '22222222-2222-2222-2222-222222222201',
      full_name: 'Ahmed Hassan',
      email: 'Ahmed_Manger@EducateMe.com',
      role: 'manager',
      department: 'Programs',
      warehouse_id: null,
      is_active: true,
      password_set: true,
      created_at: '2026-11-01T08:00:00Z',
    },
    passwordHash: '00c50ba51b75a177a282354a7e8356d31d4e5083f8b21c1d06df0d9e231062db',
  },
  {
    profile: {
      id: '22222222-2222-2222-2222-222222222202',
      full_name: 'Aya Mahmoud',
      email: 'Aya_Aswan@EducateMe.com',
      role: 'inventory_officer',
      department: 'Programs',
      warehouse_id: '11111111-1111-1111-1111-111111111101',
      is_active: true,
      password_set: true,
      created_at: '2026-11-01T08:00:00Z',
    },
    passwordHash: '0894fc74787b7366cf529aedeb3b95a9e733130f5b68ab25dd828869e5eb8de1',
  },
  {
    profile: {
      id: '22222222-2222-2222-2222-222222222203',
      full_name: 'Mohamed Maady',
      email: 'Mohamed_ma3ady@EducateMe.com',
      role: 'inventory_officer',
      department: 'Programs',
      warehouse_id: '11111111-1111-1111-1111-111111111102',
      is_active: true,
      password_set: true,
      created_at: '2026-11-01T08:00:00Z',
    },
    passwordHash: '74fea1e85a90558a662b41ba66a03cbe0953d1ada07e05f965931bd8fafc9501',
  },
  {
    profile: {
      id: '22222222-2222-2222-2222-222222222204',
      full_name: 'Heba Demyat',
      email: 'Heba_Demyat@EducateMe.com',
      role: 'inventory_officer',
      department: 'Programs',
      warehouse_id: '11111111-1111-1111-1111-111111111103',
      is_active: true,
      password_set: true,
      created_at: '2026-11-01T08:00:00Z',
    },
    passwordHash: '8234860bc4836e51541ef06244638dc511a3fe305e256a663993bf63fa0a7fb6',
  },
];

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
