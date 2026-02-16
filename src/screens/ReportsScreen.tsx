import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, RefreshControl, Alert, TextInput, StyleSheet, I18nManager } from 'react-native';
import { getAllStudentsBalances } from '../database/payments';
import { getStudentById } from '../database/students';
import { StudentBalance } from '../types';
import { formatCurrency, formatDate } from '../utils/numberConverter';
import { generateStudentReport } from '../utils/reportGenerator';
import { shareViaWhatsApp } from '../utils/sharing';


interface Props {
  navigation: any;
}

export default function ReportsScreen({ navigation }: Props) {
  const [studentsWithBalances, setStudentsWithBalances] = useState<StudentBalance[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<StudentBalance[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation]);

  const loadData = async () => {
    try {
      const data = await getAllStudentsBalances();
      setStudentsWithBalances(data);
      applySearch(data, searchQuery);

      const total = data.reduce((sum, student) => sum + student.balance, 0);
      setTotalBalance(total);
    } catch (error) {
      console.error('Error loading balances:', error);
    }
  };

  const applySearch = (data: StudentBalance[], query: string) => {
    if (!query.trim()) {
      setFilteredStudents(data);
      return;
    }
    
    const filtered = data.filter(student => 
      student.studentName.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredStudents(filtered);
  };

  useEffect(() => {
    applySearch(studentsWithBalances, searchQuery);
  }, [searchQuery]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleSendAllReports = async () => {
    if (studentsWithBalances.length === 0) {
      Alert.alert('تنبيه', 'لا توجد مستحقات لإرسالها');
      return;
    }
    
    Alert.alert(
      'إرسال التقارير',
      `سيتم إرسال ${studentsWithBalances.length} تقرير عبر واتساب`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'إرسال',
          onPress: async () => {
            let sent = 0;
            let failed = 0;
            
            for (const item of studentsWithBalances) {
              try {
                const student = await getStudentById(item.studentId);
                if (student && student.phone) {
                  const report = await generateStudentReport(student);
                  await shareViaWhatsApp(student.phone, report);
                  sent++;
                  await new Promise(resolve => setTimeout(resolve, 1000));
                } else {
                  failed++;
                }
              } catch (error) {
                failed++;
              }
            }
            
            Alert.alert(
              'اكتمل',
              `تم إرسال: ${sent}\nفشل: ${failed}`
            );
          }
        }
      ]
    );
  };

  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    if (selectionMode) {
      setSelectedStudents(new Set());
    }
  };

  const toggleStudentSelection = (studentId: number) => {
    const newSelection = new Set(selectedStudents);
    if (newSelection.has(studentId)) {
      newSelection.delete(studentId);
    } else {
      newSelection.add(studentId);
    }
    setSelectedStudents(newSelection);
  };

  const selectAll = () => {
    const allIds = new Set(studentsWithBalances.map(s => s.studentId));
    setSelectedStudents(allIds);
  };

  const deselectAll = () => {
    setSelectedStudents(new Set());
  };

  const handleSendSelectedReports = async () => {
    if (selectedStudents.size === 0) {
      Alert.alert('تنبيه', 'الرجاء تحديد طلاب لإرسال التقارير لهم');
      return;
    }
    
    Alert.alert(
      'إرسال التقارير',
      `سيتم إرسال ${selectedStudents.size} تقرير عبر واتساب`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'إرسال',
          onPress: async () => {
            let sent = 0;
            let failed = 0;
            
            for (const studentId of selectedStudents) {
              try {
                const student = await getStudentById(studentId);
                if (student && student.phone) {
                  const report = await generateStudentReport(student);
                  await shareViaWhatsApp(student.phone, report);
                  sent++;
                  await new Promise(resolve => setTimeout(resolve, 1000));
                } else {
                  failed++;
                }
              } catch (error) {
                failed++;
              }
            }
            
            Alert.alert(
              'اكتمل',
              `تم إرسال: ${sent}\nفشل: ${failed}`
            );
            setSelectionMode(false);
            setSelectedStudents(new Set());
          }
        }
      ]
    );
  };

  const renderStudent = ({ item }: { item: StudentBalance }) => {
    const isSelected = selectedStudents.has(item.studentId);
    
    return (
      <TouchableOpacity
        style={[styles.studentCard, isSelected && selectionMode && styles.studentCardSelected]}
        onPress={() => selectionMode && toggleStudentSelection(item.studentId)}
        activeOpacity={selectionMode ? 0.7 : 1}
      >
        {selectionMode && (
          <View style={styles.checkboxContainer}>
            <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
              {isSelected && <Text style={styles.checkmark}>✓</Text>}
            </View>
          </View>
        )}
        <View style={styles.studentInfo}>
          <View style={styles.studentTextContainer}>
            <Text style={styles.studentName}>{item.studentName}</Text>
          </View>
          <View style={styles.balanceContainer}>
            <Text style={styles.balanceAmount}>{formatCurrency(item.balance)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>📊 التقارير والإحصائيات</Text>
        <Text style={styles.headerSubtitle}>المدرس: عبد الله الكلكول</Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryValue}>{studentsWithBalances.length}</Text>
          <Text style={styles.summaryLabel}>👥 عدد الطلاب ذوي المستحقات</Text>
        </View>
        <View style={styles.totalBalanceCardWithButtons}>
          <View style={styles.balanceHeader}>
            <TouchableOpacity
              style={[styles.iconButton, styles.selectIconButton, selectionMode && styles.selectIconButtonActive]}
              onPress={toggleSelectionMode}
              activeOpacity={0.7}
            >
              <Text style={[styles.iconButtonText, selectionMode && styles.selectIconButtonTextActive]}>
                {selectionMode ? '✖' : '✓'}
              </Text>
            </TouchableOpacity>
            
            <Text style={styles.totalBalanceLabelTop}>💰 إجمالي المستحقات</Text>
            
            <TouchableOpacity
              style={styles.iconButton}
              onPress={selectionMode ? handleSendSelectedReports : handleSendAllReports}
              activeOpacity={0.7}
              disabled={selectionMode && selectedStudents.size === 0}
            >
              <Text style={styles.iconButtonText}>📱</Text>
              {selectionMode && selectedStudents.size > 0 && (
                <View style={styles.iconBadge}>
                  <Text style={styles.iconBadgeText}>{selectedStudents.size}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
          
          <Text style={styles.totalBalanceAmountCenter}>{formatCurrency(totalBalance)}</Text>
        </View>
      </View>

      {studentsWithBalances.length > 0 && (
        <>
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="🔍 ابحث عن طالب..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9ca3af"
            />
          </View>

          {selectionMode && (
            <View style={styles.selectionControls}>
              <TouchableOpacity
                style={styles.selectAllButton}
                onPress={selectAll}
                activeOpacity={0.7}
              >
                <Text style={styles.selectAllButtonText}>✓ الكل</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.deselectAllButton}
                onPress={deselectAll}
                activeOpacity={0.7}
              >
                <Text style={styles.deselectAllButtonText}>✖ إلغاء</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}

      <View style={styles.listHeader}>
        <Text style={styles.listHeaderText}>📋 تفاصيل المستحقات</Text>
      </View>

      <FlatList
        data={filteredStudents}
        renderItem={renderStudent}
        keyExtractor={(item) => item.studentId.toString()}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#6366f1']} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>✅</Text>
            <Text style={styles.emptyText}>رائع!</Text>
            <Text style={styles.emptySubtext}>لا توجد مستحقات معلقة</Text>
          </View>
        }
      />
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
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  headerSubtitle: {
    color: '#e0e7ff',
    fontSize: 18,
    textAlign: 'center',
    fontWeight: '600',
  },
  summaryCard: {
    backgroundColor: '#ffffff',
    margin: 16,
    padding: 24,
    borderRadius: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  summaryRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 16,
  },
  summaryLabel: {
    fontSize: 18,
    color: '#64748b',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  summaryValue: {
    fontSize: 24,
    color: '#1e293b',
    fontWeight: 'bold',
  },
  totalBalanceCard: {
    backgroundColor: '#fef3c7',
    padding: 20,
    borderRadius: 14,
    alignItems: 'center',
  },
  totalBalanceCardWithButtons: {
    backgroundColor: '#fef3c7',
    padding: 20,
    borderRadius: 14,
  },
  balanceHeader: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  totalBalanceLabelTop: {
    fontSize: 17,
    color: '#92400e',
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  totalBalanceContent: {
    alignItems: 'center',
    flex: 1,
  },
  totalBalanceAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#f59e0b',
    marginBottom: 4,
  },
  totalBalanceAmountCenter: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#f59e0b',
    textAlign: 'center',
  },
  totalBalanceLabel: {
    fontSize: 16,
    color: '#92400e',
    fontWeight: '600',
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    position: 'relative',
  },
  selectIconButton: {
    borderWidth: 2,
    borderColor: '#6366f1',
  },
  selectIconButtonActive: {
    backgroundColor: '#6366f1',
  },
  iconButtonText: {
    fontSize: 22,
    color: '#6366f1',
  },
  selectIconButtonTextActive: {
    color: '#ffffff',
  },
  iconBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  iconBadgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  searchContainer: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 17,
    textAlign: 'right',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  listHeader: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  listHeaderText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'right',
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 100,
  },
  studentCard: {
    backgroundColor: '#ffffff',
    padding: 14,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    borderRightWidth: 4,
    borderRightColor: '#dc2626',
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  lastPaymentNote: {
    backgroundColor: '#f0fdf4',
    padding: 10,
    borderRadius: 10,
    marginTop: 8,
    borderRightWidth: 3,
    borderRightColor: '#10b981',
  },
  lastPaymentLabel: {
    fontSize: 13,
    color: '#065f46',
    marginBottom: 4,
    textAlign: 'right',
  },
  lastPaymentDate: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#047857',
    textAlign: 'right',
  },
  lastPaymentAmount: {
    fontSize: 13,
    color: '#059669',
    textAlign: 'right',
    marginTop: 2,
  },
  whatsappButton: {
    backgroundColor: '#25d366',
    paddingVertical: 20,
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 20,
    elevation: 4,
  },
  whatsappButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  selectionControls: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  selectAllButton: {
    flex: 1,
    backgroundColor: '#10b981',
    paddingVertical: 10,
    borderRadius: 10,
  },
  selectAllButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  deselectAllButton: {
    flex: 1,
    backgroundColor: '#64748b',
    paddingVertical: 10,
    borderRadius: 10,
  },
  deselectAllButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  sendSelectedButton: {
    backgroundColor: '#8b5cf6',
    paddingVertical: 20,
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 20,
    elevation: 4,
  },
  sendSelectedButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  checkboxContainer: {
    marginLeft: 12,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  checkmark: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  studentCardSelected: {
    backgroundColor: '#dbeafe',
    borderColor: '#6366f1',
  },
  balanceContainer: {
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    minWidth: 100,
  },
  balanceAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#dc2626',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 100,
  },
  emptyIcon: {
    fontSize: 72,
    marginBottom: 20,
  },
  emptyText: {
    color: '#10b981',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  emptySubtext: {
    color: '#64748b',
    fontSize: 18,
    textAlign: 'center',
  },
});
