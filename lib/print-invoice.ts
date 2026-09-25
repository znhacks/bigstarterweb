import { formatDateTime } from "@/lib/i18n/format";
import { formatTransactionAmount } from "@/lib/i18n/currency";

export interface InvoicePrintData {
  id: string;
  tenant_id: string;
  provider?: string | null;
  order_id: string;
  plan_name: string;
  amount: number;
  currency?: string | null;
  amount_in_idr?: number | null;
  created_at: string;
}

export interface PrintInvoiceOptions {
  invoice: InvoicePrintData;
  locale: string;
  planDisplayName?: string;
  labels?: {
    title?: string;
    id?: string;
    prepaidService?: string;
    date?: string;
    billedTo?: string;
    orgId?: string;
    paymentMethod?: string;
    refId?: string;
    tableDesc?: string;
    tableTotal?: string;
    itemDesc?: string;
    totalPaid?: string;
    footer?: string;
  };
}

export function printInvoiceDocument({
  invoice,
  locale,
  planDisplayName,
  labels = {}
}: PrintInvoiceOptions) {
  const formattedDate = formatDateTime(invoice.created_at, locale);
  const formattedAmount = formatTransactionAmount(
    invoice.amount,
    invoice.currency,
    invoice.amount_in_idr,
    locale
  );

  const title = labels.title || "Invoice";
  const idLabel = labels.id || "ID";
  const invoiceId = `#${invoice.id.slice(0, 8).toUpperCase()}`;
  const prepaidLabel = labels.prepaidService || "Layanan Prabayar";
  const dateLabel = labels.date || "Tanggal";
  const billedToLabel = labels.billedTo || "DITAGIHKAN KE:";
  const orgIdLabel = labels.orgId || "ID Organisasi";
  const paymentMethodLabel = labels.paymentMethod || "METODE PEMBAYARAN:";
  const provider = invoice.provider ? invoice.provider.toUpperCase() : "GATEWAY PAYMENT";
  const refIdLabel = labels.refId || "Ref ID";
  const refId = `${invoice.order_id.slice(0, 15)}...`;
  const tableDescLabel = labels.tableDesc || "DESKRIPSI ITEM";
  const tableTotalLabel = labels.tableTotal || "TOTAL BIAYA";
  const planName = planDisplayName || invoice.plan_name;
  const itemDescLabel = labels.itemDesc || "Langganan paket layanan";
  const totalPaidLabel = labels.totalPaid || "Total Dibayar";
  const footerLabel =
    labels.footer || "Terima kasih atas kepercayaan Anda menggunakan layanan kami.";

  const htmlContent = `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8" />
  <title>${title} ${invoiceId}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm 20mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #111827;
      background: #ffffff;
      padding: 24px;
      font-size: 13px;
      line-height: 1.5;
    }
    .invoice-card {
      max-width: 650px;
      margin: 0 auto;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      padding: 32px;
      background: #ffffff;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 24px;
      margin-bottom: 24px;
    }
    .title {
      font-size: 24px;
      font-weight: 700;
      color: #111827;
      letter-spacing: -0.025em;
    }
    .invoice-id {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      color: #6b7280;
      margin-top: 4px;
    }
    .header-right {
      text-align: right;
    }
    .prepaid {
      font-size: 14px;
      font-weight: 600;
      color: #111827;
    }
    .date {
      font-size: 12px;
      color: #6b7280;
      margin-top: 4px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 24px;
      font-size: 12px;
    }
    .info-label {
      font-weight: 600;
      letter-spacing: 0.05em;
      color: #6b7280;
      text-transform: uppercase;
      font-size: 11px;
    }
    .info-value {
      font-size: 13px;
      font-weight: 600;
      color: #111827;
      margin-top: 4px;
    }
    .info-sub {
      color: #6b7280;
      margin-top: 2px;
      word-break: break-all;
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 11px;
    }
    .info-right {
      text-align: right;
    }
    .table-container {
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      overflow: hidden;
      margin-bottom: 20px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    th {
      background-color: #f9fafb;
      color: #4b5563;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 12px 16px;
      border-bottom: 1px solid #e5e7eb;
    }
    th.text-right, td.text-right {
      text-align: right;
    }
    td {
      padding: 16px;
      border-bottom: 1px solid #e5e7eb;
      vertical-align: top;
    }
    .item-name {
      font-size: 13px;
      font-weight: 600;
      color: #111827;
      text-transform: capitalize;
    }
    .item-sub {
      font-size: 11px;
      color: #6b7280;
      margin-top: 4px;
    }
    .item-amount {
      font-size: 14px;
      font-weight: 700;
      color: #111827;
    }
    .total-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background-color: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 16px 20px;
      margin-bottom: 24px;
    }
    .total-label {
      font-size: 14px;
      font-weight: 700;
      color: #111827;
    }
    .total-amount {
      font-size: 18px;
      font-weight: 800;
      color: #111827;
    }
    .footer {
      border-top: 1px solid #e5e7eb;
      padding-top: 16px;
      text-align: center;
      font-size: 11px;
      color: #9ca3af;
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div class="header">
      <div>
        <h1 class="title">${title}</h1>
        <div class="invoice-id">${idLabel}: ${invoiceId}</div>
      </div>
      <div class="header-right">
        <div class="prepaid">${prepaidLabel}</div>
        <div class="date">${dateLabel}: ${formattedDate}</div>
      </div>
    </div>

    <div class="info-grid">
      <div>
        <div class="info-label">${billedToLabel}</div>
        <div class="info-value">${orgIdLabel}</div>
        <div class="info-sub">${invoice.tenant_id}</div>
      </div>
      <div class="info-right">
        <div class="info-label">${paymentMethodLabel}</div>
        <div class="info-value">${provider}</div>
        <div class="info-sub">${refIdLabel}: ${refId}</div>
      </div>
    </div>

    <div class="table-container">
      <table>
        <thead>
          <tr>
            <th>${tableDescLabel}</th>
            <th class="text-right">${tableTotalLabel}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div class="item-name">${planName}</div>
              <div class="item-sub">${itemDescLabel}</div>
            </td>
            <td class="text-right">
              <div class="item-amount">${formattedAmount}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="total-box">
      <span class="total-label">${totalPaidLabel}</span>
      <span class="total-amount">${formattedAmount}</span>
    </div>

    <div class="footer">
      ${footerLabel}
    </div>
  </div>
</body>
</html>`;

  // Use hidden iframe to trigger print without any theme or layout conflicts
  let iframe = document.getElementById("invoice-print-frame") as HTMLIFrameElement | null;
  if (!iframe) {
    iframe = document.createElement("iframe");
    iframe.id = "invoice-print-frame";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";
    document.body.appendChild(iframe);
  }

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    window.print();
    return;
  }

  doc.open();
  doc.write(htmlContent);
  doc.close();

  setTimeout(() => {
    try {
      iframe?.contentWindow?.focus();
      iframe?.contentWindow?.print();
    } catch {
      window.print();
    }
  }, 100);
}
