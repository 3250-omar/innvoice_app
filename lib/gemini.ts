import { GEMINI_API_KEY, GEMINI_MODEL } from './config';

export interface InvoiceItem {
  name: string;
  qty: number;
}

export async function extractInvoiceItems(base64Image: string): Promise<InvoiceItem[]> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  const body = {
    contents: [{
      parts: [
        {
          inline_data: {
            mime_type: 'image/jpeg',
            data: base64Image
          }
        },
        {
          text: `استخرج جميع بنود هذه الفاتورة أو قائمة الأصناف.
أرجع JSON فقط بدون أي نص إضافي أو markdown بهذا الشكل:
[{"name":"اسم الصنف","qty":1},{"name":"صنف آخر","qty":2}]
- name: اسم الصنف كما هو مكتوب
- qty: الكمية (رقم، لو مش موجودة اكتب 1)
أرجع JSON array فقط بدون أي كلام تاني.`
        }
      ]
    }],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 2048
    }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || 'خطأ في Gemini API');
  }

  const data = await res.json();
  let text = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  text = text.replace(/```json|```/g, '').trim();
  
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('فشل تحليل الفاتورة — جرب صورة أوضح');
  }
}
