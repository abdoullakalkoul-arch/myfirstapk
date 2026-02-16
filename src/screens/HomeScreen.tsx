import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, RefreshControl, TextInput, StyleSheet, I18nManager } from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { getAllStudents, getIndividualStudents } from '../database/students';
import { calculateStudentBalance } from '../database/payments';
import { Student } from '../types';
import { formatCurrency, formatNumber } from '../utils/numberConverter';

// RTL is handled in root layout

export default function HomeScreen() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [balances, setBalances] = useState<{ [key: number]: number }>({});
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'individual' | 'group'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    try {
      let data: Student[];
      if (filterType === 'individual') {
        data = await getIndividualStudents();
      } else if (filterType === 'group') {
        data = await getAllStudents();
        data = data.filter(s => s.groupId !== null);
      } else {
        data = await getAllStudents();
      }
      
      setStudents(data);
      applySearch(data, searchQuery);
      
      const newBalances: { [key: number]: number } = {};
      for (const student of data) {
        newBalances[student.id] = await calculateStudentBalance(student.id);
      }
      setBalances(newBalances);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const applySearch = (data: Student[], query: string) => {
    if (!query.trim()) {
      setFilteredStudents(data);
      return;
    }
    
    const filtered = data.filter(student => 
      student.name.toLowerCase().includes(query.toLowerCase()) ||
      student.grade.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredStudents(filtered);
  };

  useEffect(() => {
    applySearch(students, searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    loadData();
  }, [filterType]);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [filterType])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const renderStudent = ({ item }: { item: Student }) => (
    <TouchableOpacity
      style={styles.studentCard}
      onPress={() => router.push(`/student-details/${item.id}` as any)}
      activeOpacity={0.7}
    >
      <View style={styles.studentInfo}>
        <View style={styles.studentTextContainer}>
          <Text style={styles.studentName}>{item.name}</Text>
          <Text style={styles.studentDetail}>📚 الصف: {item.grade}</Text>
          <Text style={styles.studentDetail}>💰 السعر: {formatCurrency(item.price)}</Text>
        </View>
        <View style={styles.balanceContainer}>
          <Text style={[styles.balanceAmount, balances[item.id] > 0 ? styles.balancePositive : styles.balanceZero]}>
            {formatCurrency(balances[item.id] || 0)}
          </Text>
          <Text style={styles.balanceLabel}>المستحق</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📖 محاسبة مدرس اللغة الإنجليزية</Text>
        <Text style={styles.headerSubtitle}>المدرس: عبد الله الكلكول</Text>
      </View>

      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'all' && styles.filterButtonActive]}
          onPress={() => setFilterType('all')}
          activeOpacity={0.7}
        >
          <Text style={[styles.filterText, filterType === 'all' && styles.filterTextActive]}>
            📋 الكل
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'individual' && styles.filterButtonActive]}
          onPress={() => setFilterType('individual')}
          activeOpacity={0.7}
        >
          <Text style={[styles.filterText, filterType === 'individual' && styles.filterTextActive]}>
            👤 فردي
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, filterType === 'group' && styles.filterButtonActive]}
          onPress={() => setFilterType('group')}
          activeOpacity={0.7}
        >
          <Text style={[styles.filterText, filterType === 'group' && styles.filterTextActive]}>
            👥 مجموعات
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 ابحث عن طالب..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#9ca3af"
        />
      </View>

      <FlatList
        data={filteredStudents}
        renderItem={renderStudent}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6366f1']} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📝</Text>
            <Text style={styles.emptyText}>لا يوجد طلاب حالياً</Text>
            <Text style={styles.emptySubtext}>اضغط على زر + لإضافة طالب/ـة جديد/ة</Text>
          </View>
        }
      />

      <TouchableOpacity
        style={styles.fabButton}
        onPress={() => router.push('/add-student' as any)}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  header: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 28,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: '#e0e7ff',
    fontSize: 20,
    textAlign: 'center',
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row-reverse',
    padding: 12,
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  filterButtonActive: {
    backgroundColor: '#6366f1',
    elevation: 2,
  },
  filterText: {
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 18,
    color: '#475569',
  },
  filterTextActive: {
    color: '#ffffff',
  },
  searchContainer: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 18,
    textAlign: 'right',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  listContent: {
    padding: 16,
    paddingBottom: 100,
  },
  studentCard: {
    backgroundColor: '#ffffff',
    padding: 22,
    marginBottom: 16,
    borderRadius: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderRightWidth: 5,
    borderRightColor: '#6366f1',
  },
  studentInfo: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  studentTextContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  studentName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 10,
  },
  studentDetail: {
    fontSize: 18,
    color: '#64748b',
    marginTop: 6,
  },
  balanceContainer: {
    alignItems: 'flex-start',
    backgroundColor: '#f8fafc',
    padding: 14,
    borderRadius: 14,
    minWidth: 120,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  balancePositive: {
    color: '#dc2626',
  },
  balanceZero: {
    color: '#16a34a',
  },
  balanceLabel: {
    fontSize: 15,
    color: '#64748b',
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 24,
  },
  emptyText: {
    color: '#475569',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 12,
  },
  emptySubtext: {
    color: '#94a3b8',
    fontSize: 18,
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 26,
  },
  fabButton: {
    position: 'absolute',
    bottom: 28,
    left: 28,
    backgroundColor: '#6366f1',
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
  },
  fabText: {
    color: '#ffffff',
    fontSize: 40,
    fontWeight: 'bold',
    marginTop: -4,
  },
});
