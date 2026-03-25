import React, { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, TextInput,
  StyleSheet, Alert, ActivityIndicator, Image, Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { extractInvoiceItems } from '../../lib/gemini';
import { findProduct } from '../../lib/supabase';
import { generateAndShareWord } from '../../lib/wordExport';

interface LineItem {
  name: string;
  qty: number;
  unitPrice: number | null;
  dbName: string | null;
}

type Step = 'upload' | 'loading' | 'results';

export default function InvoiceScreen() {
  const [step, setStep] = useState<Step>('upload');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [items, setItems] = useState<LineItem[]>([]);
  const [clientName, setClientName] = useState('');
  const [loaderMsg, setLoaderMsg] = useState('');
  const [discountVal, setDiscountVal] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [exporting, setExporting] = useState(false);

  const subtotal = items.reduce((acc, item) => {
    return acc + (item.unitPrice !== null ? item.unitPrice * item.qty : 0);
  }, 0);

  const discountAmt = (() => {
    const dv = parseFloat(discountVal) || 0;
    const amt = discountType === 'percent' ? (subtotal * dv / 100) : dv;
    return Math.min(amt, subtotal);
  })();

  const total = subtotal - discountAmt;

  const pickImage = async (fromCamera: boolean) => {
    const { status } = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('تنبيه', 'محتاج صلاحية الوصول للكاميرا أو الصور');
      return;
    }

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.8, base64: false })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.8 });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const analyzeInvoice = async () => {
    if (!imageUri) return;
    setStep('loading');
    setLoaderMsg('📸 جاري قراءة الصورة...');

    try {
      // Read image as base64
      const base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64
      });

      setLoaderMsg('🤖 Gemini بيحلل الفاتورة...');
      const extracted = await extractInvoiceItems(base64);

      if (!extracted.length) throw new Error('مفيش بنود اتستخرجت — جرب صورة أوضح');

      setLoaderMsg(`🔍 بيبحث عن أسعار ${extracted.length} صنف...`);
      const enriched: LineItem[] = [];

      for (const item of extracted) {
        const match = await findProduct(item.name);
        enriched.push({
          name: item.name,
          qty: item.qty || 1,
          unitPrice: match ? Number(match['السعر']) : null,
          dbName: match ? match['الصنف'] : null,
        });
      }

      setItems(enriched);
      setStep('results');
    } catch (e: any) {
      setStep('upload');
      Alert.alert('❌ خطأ', e.message || 'حدث خطأ غير متوقع');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await generateAndShareWord(items, subtotal, discountAmt, total, clientName);
    } catch (e: any) {
      Alert.alert('خطأ', e.message);
    } finally {
      setExporting(false);
    }
  };

  const reset = () => {
    setStep('upload');
    setImageUri(null);
    setItems([]);
    setClientName('');
    setDiscountVal('');
    setDiscountType('percent');
  };

  // ── UPLOAD STEP ──────────────────────────────────────
  if (step === 'upload') {
    return (
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>👤 بيانات العميل</Text>
          <TextInput
            style={styles.input}
            placeholder="اسم العميل (اختياري)"
            placeholderTextColor="#64748b"
            value={clientName}
            onChangeText={setClientName}
            textAlign="right"
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>📸 رفع صورة الفاتورة</Text>

          <TouchableOpacity style={styles.cameraBtn} onPress={() => pickImage(true)}>
            <Text style={styles.cameraBtnIcon}>📷</Text>
            <Text style={styles.cameraBtnText}>التقط صورة بالكاميرا</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.cameraBtn, styles.galleryBtn]} onPress={() => pickImage(false)}>
            <Text style={styles.cameraBtnIcon}>🖼️</Text>
            <Text style={styles.cameraBtnText}>اختر من المعرض</Text>
          </TouchableOpacity>

          {imageUri && (
            <View style={{ marginTop: 12 }}>
              <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="contain" />
              <TouchableOpacity
                style={[styles.btnPrimary, { marginTop: 12 }]}
                onPress={analyzeInvoice}
              >
                <Text style={styles.btnPrimaryText}>🔍 تحليل الفاتورة بالذكاء الاصطناعي</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    );
  }

  // ── LOADING STEP ──────────────────────────────────────
  if (step === 'loading') {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#00d4ff" />
        <Text style={styles.loaderText}>{loaderMsg}</Text>
        <Text style={styles.loaderSub}>ارجع في ثوان...</Text>
      </View>
    );
  }

  // ── RESULTS STEP ──────────────────────────────────────
  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>📋 البنود المستخرجة ({items.length})</Text>

        {/* Header row */}
        <View style={styles.tableHeader}>
          <Text style={[styles.th, { flex: 3 }]}>الصنف</Text>
          <Text style={[styles.th, { flex: 1 }]}>كمية</Text>
          <Text style={[styles.th, { flex: 2 }]}>سعر الوحدة</Text>
          <Text style={[styles.th, { flex: 2 }]}>الإجمالي</Text>
        </View>

        {items.map((item, i) => {
          const lineTotal = item.unitPrice !== null ? item.unitPrice * item.qty : 0;
          const found = item.unitPrice !== null;
          return (
            <View key={i} style={[styles.tableRow, i % 2 === 0 ? styles.rowEven : styles.rowOdd]}>
              <View style={{ flex: 3 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                {!found && <Text style={styles.notFound}>غير موجود</Text>}
                {found && item.dbName && item.dbName !== item.name &&
                  <Text style={styles.matchedName}>{item.dbName}</Text>}
              </View>
              <Text style={[styles.td, { flex: 1 }]}>×{item.qty}</Text>
              <Text style={[styles.td, { flex: 2, color: found ? '#10b981' : '#ef4444' }]}>
                {found ? item.unitPrice!.toLocaleString('ar-EG') + '\nج.م' : '—'}
              </Text>
              <Text style={[styles.td, { flex: 2, color: '#f59e0b', fontWeight: '700' }]}>
                {found ? lineTotal.toLocaleString('ar-EG') + '\nج.م' : '—'}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Summary */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>💰 الحساب</Text>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>المجموع الفرعي</Text>
          <Text style={styles.summaryVal}>{subtotal.toLocaleString('ar-EG')} ج.م</Text>
        </View>

        {/* Discount */}
        <View style={{ marginVertical: 10 }}>
          <Text style={styles.discLabel}>خصم (اختياري)</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1, textAlign: 'center' }]}
              placeholder="0"
              placeholderTextColor="#64748b"
              keyboardType="numeric"
              value={discountVal}
              onChangeText={setDiscountVal}
            />
            <TouchableOpacity
              style={styles.discTypeBtn}
              onPress={() => setDiscountType(dt => dt === 'percent' ? 'fixed' : 'percent')}
            >
              <Text style={styles.discTypeTxt}>
                {discountType === 'percent' ? '%' : 'ج.م'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {discountAmt > 0 && (
          <View style={styles.summaryRow}>
            <Text style={[styles.summaryLabel, { color: '#ef4444' }]}>الخصم</Text>
            <Text style={[styles.summaryVal, { color: '#ef4444' }]}>
              − {discountAmt.toLocaleString('ar-EG')} ج.م
            </Text>
          </View>
        )}

        <View style={[styles.summaryRow, styles.totalRow]}>
          <Text style={styles.totalLabel}>✅ الإجمالي النهائي</Text>
          <Text style={styles.totalVal}>{total.toLocaleString('ar-EG')} ج.م</Text>
        </View>
      </View>

      {/* Buttons */}
      <TouchableOpacity
        style={[styles.btnPrimary, exporting && { opacity: 0.6 }]}
        onPress={handleExport}
        disabled={exporting}
      >
        {exporting
          ? <ActivityIndicator color="#0a0e1a" />
          : <Text style={styles.btnPrimaryText}>📄 تصدير ومشاركة الفاتورة</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnSecondary} onPress={reset}>
        <Text style={styles.btnSecondaryText}>🔄 فاتورة جديدة</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0e1a' },
  centered: { justifyContent: 'center', alignItems: 'center', gap: 16 },
  card: {
    backgroundColor: '#111827',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1e2d45',
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: {
    color: '#00d4ff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 14,
  },
  input: {
    backgroundColor: '#1a2235',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e2d45',
    padding: 12,
    color: '#e2e8f0',
    fontSize: 14,
    marginBottom: 4,
  },
  cameraBtn: {
    backgroundColor: '#1a2235',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1e2d45',
    padding: 18,
    alignItems: 'center',
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
  galleryBtn: { borderColor: '#7c3aed', borderStyle: 'dashed' },
  cameraBtnIcon: { fontSize: 24 },
  cameraBtnText: { color: '#e2e8f0', fontSize: 15, fontWeight: '600' },
  preview: { width: '100%', height: 220, borderRadius: 12, backgroundColor: '#1a2235' },
  btnPrimary: {
    backgroundColor: '#00d4ff',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#00d4ff',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  btnPrimaryText: { color: '#0a0e1a', fontSize: 15, fontWeight: '900' },
  btnSecondary: {
    backgroundColor: '#1a2235',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e2d45',
    marginBottom: 10,
  },
  btnSecondaryText: { color: '#64748b', fontSize: 14, fontWeight: '600' },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#0a0e1a',
    borderRadius: 8,
    padding: 8,
    marginBottom: 4,
  },
  th: { color: '#00d4ff', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  tableRow: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 8,
    marginBottom: 4,
    alignItems: 'center',
  },
  rowEven: { backgroundColor: '#111827' },
  rowOdd: { backgroundColor: '#0f1929' },
  itemName: { color: '#e2e8f0', fontSize: 12, fontWeight: '600', textAlign: 'right' },
  notFound: {
    color: '#ef4444', fontSize: 10,
    backgroundColor: 'rgba(239,68,68,0.1)',
    paddingHorizontal: 4, borderRadius: 4, alignSelf: 'flex-start', marginTop: 2
  },
  matchedName: { color: '#64748b', fontSize: 10, marginTop: 2 },
  td: { color: '#e2e8f0', fontSize: 12, textAlign: 'center' },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e2d45',
  },
  summaryLabel: { color: '#94a3b8', fontSize: 14 },
  summaryVal: { color: '#e2e8f0', fontSize: 14, fontWeight: '700' },
  discLabel: { color: '#94a3b8', fontSize: 12, marginBottom: 6 },
  discTypeBtn: {
    backgroundColor: '#1a2235',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#00d4ff',
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 50,
  },
  discTypeTxt: { color: '#00d4ff', fontSize: 16, fontWeight: '900' },
  totalRow: {
    borderBottomWidth: 0,
    marginTop: 6,
    paddingTop: 10,
  },
  totalLabel: { color: '#f59e0b', fontSize: 16, fontWeight: '900' },
  totalVal: { color: '#f59e0b', fontSize: 20, fontWeight: '900' },
  loaderText: { color: '#00d4ff', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  loaderSub: { color: '#64748b', fontSize: 12 },
});
