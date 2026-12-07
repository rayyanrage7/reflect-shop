// Format currency in INR or standard number format
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

// Generate serial numbers for inventory/purchase: e.g. REF-20261130-9482
export function generateSerialNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `REF-${dateStr}-${randomSuffix}`;
}

// Generate service job number: e.g. SRV-2611-3829
export function generateServiceNumber(): string {
  const now = new Date();
  const yearSuffix = now.getFullYear().toString().slice(-2);
  const monthSuffix = String(now.getMonth() + 1).padStart(2, '0');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `SRV-${yearSuffix}${monthSuffix}-${randomSuffix}`;
}

// Generate invoice number: e.g. INV-202611-4821
export function generateInvoiceNumber(): string {
  const now = new Date();
  const yearMonth = now.getFullYear().toString() + String(now.getMonth() + 1).padStart(2, '0');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `INV-${yearMonth}-${randomSuffix}`;
}

// Check if IMEI is explicitly marked as N/A
export function isImeiNotApplicable(imei?: string | null): boolean {
  if (!imei) return false;
  const clean = imei.trim().toUpperCase();
  return clean === 'N/A' || clean === 'NA';
}

// 15 digit IMEI validator
export function isValidIMEI(imei: string): boolean {
  if (!imei) return false;
  const clean = imei.trim();
  return /^\d{15}$/.test(clean);
}

// Phone validator (supports 10-digit Indian numbers or standard international formats)
export function isValidPhone(phone: string): boolean {
  if (!phone) return false;
  const clean = phone.replace(/[\s-]/g, '');
  return /^\+?[0-9]{10,14}$/.test(clean);
}
