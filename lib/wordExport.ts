import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { COMPANY_NAME } from "./config";

export interface InvoiceLineItem {
  name: string;
  qty: number;
  unitPrice: number | null;
  dbName: string | null;
}

function toArabicNum(n: number): string {
  return n.toLocaleString("ar-EG");
}

function buildDocxBuffer(
  items: InvoiceLineItem[],
  subtotal: number,
  discount: number,
  total: number,
  clientName: string,
  invoiceNo: string,
  date: string,
  companyName: string,
): string {
  // Build RTF-based document (works universally without native modules)
  // We'll generate HTML that Word can open
  const rows = items
    .map((item, i) => {
      const lineTotal = item.unitPrice !== null ? item.unitPrice * item.qty : 0;
      const bg = i % 2 === 0 ? "#ffffff" : "#f0f9ff";
      return `
      <tr style="background:${bg}">
        <td style="border:1px solid #ddd;padding:8px;text-align:center">${i + 1}</td>
        <td style="border:1px solid #ddd;padding:8px;text-align:right">${item.name}</td>
        <td style="border:1px solid #ddd;padding:8px;text-align:center">${item.qty}</td>
        <td style="border:1px solid #ddd;padding:8px;text-align:center">
          ${item.unitPrice !== null ? toArabicNum(item.unitPrice) + " ج.م" : "غير محدد"}
        </td>
        <td style="border:1px solid #ddd;padding:8px;text-align:center">
          ${item.unitPrice !== null ? toArabicNum(lineTotal) + " ج.م" : "—"}
        </td>
      </tr>`;
    })
    .join("");

  const discountRow =
    discount > 0
      ? `
    <tr style="background:#fff5f5">
      <td colspan="4" style="border:1px solid #ddd;padding:8px;text-align:right;color:red">الخصم</td>
      <td style="border:1px solid #ddd;padding:8px;text-align:center;color:red">− ${toArabicNum(discount)} ج.م</td>
    </tr>`
      : "";

  const html = `
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="UTF-8">
<style>
  body { font-family: Arial, sans-serif; direction: rtl; margin: 40px; color: #111; }
  h1 { color: #0a0e1a; font-size: 28px; text-align: center; margin-bottom: 4px; }
  .subtitle { text-align: center; color: #666; font-size: 14px; margin-bottom: 20px; }
  .info { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th { background: #0a0e1a; color: white; padding: 10px; text-align: center; border: 1px solid #333; }
  .total-row td { background: #0a0e1a; color: #ffd700; font-weight: bold; font-size: 16px; padding: 10px; border: 1px solid #333; text-align: center; }
  .subtotal-row td { background: #f8faff; padding: 8px; border: 1px solid #ddd; text-align: center; }
  .footer { text-align: center; margin-top: 40px; color: #888; font-style: italic; }
</style>
</head>
<body>
  <h1>${companyName}</h1>
  <div class="subtitle">فاتورة رقم: ${invoiceNo} &nbsp;|&nbsp; التاريخ: ${date}</div>
  <div class="info">
    <div><strong>العميل:</strong> ${clientName}</div>
    <div><strong>رقم الفاتورة:</strong> ${invoiceNo}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th width="5%">#</th>
        <th width="40%">الصنف</th>
        <th width="10%">الكمية</th>
        <th width="20%">سعر الوحدة</th>
        <th width="25%">الإجمالي</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
      <tr class="subtotal-row">
        <td colspan="4" style="text-align:right">المجموع الفرعي</td>
        <td>${toArabicNum(subtotal)} ج.م</td>
      </tr>
      ${discountRow}
      <tr class="total-row">
        <td colspan="4">✅ الإجمالي النهائي</td>
        <td>${toArabicNum(total)} ج.م</td>
      </tr>
    </tbody>
  </table>
  <div class="footer">شكراً لتعاملكم معنا</div>
</body>
</html>`;

  // Convert to base64
  return btoa(unescape(encodeURIComponent(html)));
}

export async function generateAndShareWord(
  items: InvoiceLineItem[],
  subtotal: number,
  discount: number,
  total: number,
  clientName: string,
): Promise<void> {
  const invoiceNo = "INV-" + Date.now().toString().slice(-6);
  const date = new Date().toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const base64 = buildDocxBuffer(
    items,
    subtotal,
    discount,
    total,
    clientName || "عميل كريم",
    invoiceNo,
    date,
    COMPANY_NAME,
  );

  const fileUri = FileSystem.documentDirectory + `فاتورة-${invoiceNo}.html`;
  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType: "text/html",
      dialogTitle: "مشاركة الفاتورة",
      UTI: "public.html",
    });
  } else {
    throw new Error("المشاركة غير متاحة على هذا الجهاز");
  }
}
