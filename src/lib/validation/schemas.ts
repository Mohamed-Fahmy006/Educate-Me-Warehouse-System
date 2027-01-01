import { z } from 'zod';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EMAIL_DOMAINS = ['educateme.org', 'educateme.com'];

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .refine(
      (val) => {
        const domain = val.split('@')[1]?.toLowerCase() ?? '';
        return ALLOWED_EMAIL_DOMAINS.includes(domain);
      },
      {
        message: 'Invalid account domain. Use your @educateme.org or @educateme.com email.',
      }
    ),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerEmployeeSchema = z
  .object({
    full_name: z.string().trim().min(2, 'Full name is required').max(120),
    email: z
      .string()
      .trim()
      .email('Enter a valid institutional email address')
      .refine(
        (val) => {
          const domain = val.split('@')[1]?.toLowerCase() ?? '';
          return ALLOWED_EMAIL_DOMAINS.includes(domain);
        },
        {
          message: 'Employee email must use @educateme.org or @educateme.com.',
        }
      ),
    role: z.enum(['manager', 'inventory_officer', 'staff']),
    warehouse_id: z.string().nullable(),
    department: z.string().trim().min(2).max(80).default('Programs'),
  })
  .refine((data) => data.role === 'manager' || Boolean(data.warehouse_id), {
    message: 'Branch assignment is required for Warehouse Officers and Staff.',
    path: ['warehouse_id'],
  });

export const setEmployeePasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email('Enter your registered institutional email')
      .refine(
        (val) => {
          const domain = val.split('@')[1]?.toLowerCase() ?? '';
          return ALLOWED_EMAIL_DOMAINS.includes(domain);
        },
        {
          message: 'Email must use @educateme.org or @educateme.com.',
        }
      ),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const itemFormSchema = z
  .object({
    name: z.string().min(2, 'Item name is required').max(140),
    description: z.string().max(1000).optional().nullable(),
    category: z.enum(['consumable', 'durable_asset']),
    quantity_total: z.coerce.number().int().min(0, 'Must be 0 or more'),
    quantity_available: z.coerce.number().int().min(0, 'Must be 0 or more'),
    min_threshold: z.coerce.number().int().min(0).default(5),
    color: z.string().max(60).optional().nullable(),
    physical_properties: z
      .array(
        z.enum([
          'fragile',
          'heavy',
          'temperature_sensitive',
          'optical',
          'battery_operated',
        ])
      )
      .default([]),
    condition: z.enum(['new', 'used_good', 'used_fair', 'damaged']),
    is_reusable: z.boolean().default(true),
    storage_location: z.string().min(2, 'Storage zone/shelf is required').max(100),
    item_guidelines: z.string().max(1000).optional().nullable(),
  })
  .refine((data) => data.quantity_available <= data.quantity_total, {
    message: 'Available quantity cannot exceed total physical count',
    path: ['quantity_available'],
  });

export const loanRequestSchema = z.object({
  borrower_name: z.string().min(2, 'Borrower name is required').max(120),
  project_name: z.string().min(2, 'Project or workshop name is required').max(160),
  project_manager: z.string().min(2, 'Supervising Project Manager is required').max(120),
  loan_duration_days: z.coerce.number().int().min(1, 'Minimum 1 day').max(365),
  requested_date: z.string().min(1, 'Requested date is required'),
  notes: z.string().max(1000).optional().nullable(),
  sop_acknowledged: z.boolean().refine((val) => val === true, {
    message: 'You must acknowledge warehouse handling & transport SOPs before submitting',
  }),
  items: z
    .array(
      z.object({
        item_id: z.string().min(1),
        quantity_requested: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
      })
    )
    .min(1, 'Select at least one item to request'),
});

export const loanRejectionSchema = z.object({
  rejection_reason: z
    .string()
    .min(5, 'Provide a clear operational justification (at least 5 characters)')
    .max(500),
});

export const returnInspectionSchema = z.object({
  items: z.array(
    z.object({
      loan_request_item_id: z.string().min(1),
      return_condition: z.enum(['new', 'used_good', 'used_fair', 'damaged']),
      is_reusable_on_return: z.boolean(),
    })
  ),
  notes: z.string().max(500).optional().nullable(),
});

export const guidelineSchema = z.object({
  warehouse_id: z.string().nullable(),
  scope: z.enum(['warehouse', 'facility', 'handling', 'safety', 'audit', 'loan_policy']),
  title: z.string().min(3, 'Title is required').max(160),
  content: z.string().min(10, 'Procedure content is required').max(3000),
  severity_or_priority: z.enum(['info', 'important', 'critical']),
  requires_acknowledgment: z.boolean().default(false),
});

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return 'Only JPEG, PNG, and WebP images are permitted.';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Image exceeds the 5 MB maximum upload size.';
  }
  return null;
}
