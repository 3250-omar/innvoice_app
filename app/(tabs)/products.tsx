import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { getAllProducts, Product } from "../../lib/supabase";

export default function ProductsScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filtered, setFiltered] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      setError("");
      const data = await getAllProducts();
      setProducts(data);
      setFiltered(data);
    } catch (e: any) {
      setError(e.message || "فشل تحميل الأصناف");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!search.trim()) {
      setFiltered(products);
      return;
    }
    const q = search.toLowerCase();
    setFiltered(
      products.filter(
        (p) =>
          (p["الصنف"] || "").toLowerCase().includes(q) ||
          (p["الفئه"] || "").toLowerCase().includes(q),
      ),
    );
  }, [search, products]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  // Group by category
  const grouped = filtered.reduce(
    (acc, p) => {
      const cat = p["الفئه"] || "أخرى";
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(p);
      return acc;
    },
    {} as Record<string, Product[]>,
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#00d4ff" />
        <Text style={styles.loadingText}>جاري تحميل الأصناف...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={{ fontSize: 40 }}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={load}>
          <Text style={styles.retryText}>إعادة المحاولة</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Search */}
      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="ابحث عن صنف أو فئة..."
          placeholderTextColor="#64748b"
          value={search}
          onChangeText={setSearch}
          textAlign="right"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Text style={{ color: "#64748b", fontSize: 18, paddingLeft: 8 }}>
              ✕
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.countText}>
        {filtered.length} صنف من أصل {products.length}
      </Text>

      <ScrollView
        contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#00d4ff"
          />
        }
      >
        {Object.entries(grouped).map(([cat, items]) => (
          <View key={cat} style={{ marginBottom: 16 }}>
            {/* Category header */}
            <View style={styles.catHeader}>
              <Text style={styles.catTitle}>📁 {cat}</Text>
              <Text style={styles.catCount}>{items.length}</Text>
            </View>

            {items.map((p, i) => (
              <View
                key={p.id}
                style={[
                  styles.productCard,
                  i % 2 === 0 ? styles.even : styles.odd,
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.productName}>{p["الصنف"] || "—"}</Text>
                </View>
                <Text style={styles.productPrice}>
                  {Number(p["السعر"]).toLocaleString("ar-EG")} ج.م
                </Text>
              </View>
            ))}
          </View>
        ))}

        {filtered.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={{ fontSize: 48 }}>🔍</Text>
            <Text style={styles.emptyText}>مفيش نتائج لـ "{search}"</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0e1a" },
  centered: { justifyContent: "center", alignItems: "center", gap: 12 },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#111827",
    margin: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#1e2d45",
    paddingHorizontal: 14,
  },
  searchIcon: { fontSize: 16, marginLeft: 4 },
  searchInput: { flex: 1, color: "#e2e8f0", fontSize: 14, padding: 12 },
  countText: {
    color: "#64748b",
    fontSize: 12,
    textAlign: "center",
    marginBottom: 4,
  },
  catHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  catTitle: { color: "#00d4ff", fontSize: 13, fontWeight: "700" },
  catCount: {
    color: "#00d4ff",
    fontSize: 11,
    backgroundColor: "rgba(0,212,255,0.1)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  productCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 10,
    padding: 12,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: "#1e2d45",
  },
  even: { backgroundColor: "#111827" },
  odd: { backgroundColor: "#0f1929" },
  productName: { color: "#e2e8f0", fontSize: 13, fontWeight: "600" },
  productPrice: { color: "#00d4ff", fontSize: 15, fontWeight: "900" },
  loadingText: { color: "#64748b", fontSize: 14, marginTop: 8 },
  errorText: {
    color: "#ef4444",
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  retryBtn: {
    backgroundColor: "#00d4ff",
    borderRadius: 10,
    padding: 12,
    paddingHorizontal: 24,
    marginTop: 8,
  },
  retryText: { color: "#0a0e1a", fontWeight: "700" },
  emptyState: { alignItems: "center", paddingVertical: 40, gap: 10 },
  emptyText: { color: "#64748b", fontSize: 14 },
});
