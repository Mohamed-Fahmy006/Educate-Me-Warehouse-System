import type { InventoryItem, LoanRequest, Warehouse } from '@/types/database';

export function exportOperationalCsv(
  branchLabel: string,
  items: InventoryItem[],
  loans: LoanRequest[],
  warehouses: Warehouse[]
) {
  const whMap = new Map(warehouses.map((w) => [w.id, w.code]));
  const headers = [
    'Branch',
    'Item Name',
    'Category',
    'Condition',
    'Total Qty',
    'Available Qty',
    'Min Threshold',
    'Storage Location',
    'Physical Properties',
  ];

  const rows = items.map((item) => [
    whMap.get(item.warehouse_id) ?? item.warehouse_id,
    `"${item.name.replace(/"/g, '""')}"`,
    item.category,
    item.condition,
    item.quantity_total,
    item.quantity_available,
    item.min_threshold,
    `"${item.storage_location}"`,
    `"${item.physical_properties.join(', ')}"`,
  ]);

  const overdueCount = loans.filter((l) => l.status === 'overdue').length;
  const pendingCount = loans.filter((l) => l.status === 'pending').length;

  const summary = [
    [],
    ['Summary Metric', 'Value'],
    ['Branch Scope', `"${branchLabel}"`],
    ['Pending Loan Approvals', pendingCount],
    ['Overdue Loans', overdueCount],
    ['Generated At', new Date().toISOString()],
  ];

  const csvContent = [
    headers.join(','),
    ...rows.map((r) => r.join(',')),
    ...summary.map((s) => s.join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `educate-me-inventory-${branchLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerPdfBriefPrint() {
  if (typeof window !== 'undefined') {
    window.print();
  }
}
