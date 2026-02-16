import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert, ScrollView, TextInput, StyleSheet, I18nManager } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { getGroupById } from '@/src/database/groups';
import { getStudentsByGroup } from '@/src/database/students';
import { calculateStudentBalance } from '@/src/database/payments';
import { Group, Student } from '@/src/types';
import { formatCurrency } from '@/src/utils/numberConverter';
import { generateGroupReport, generateStudentReport } from '@/src/utils/reportGenerator';
import { shareViaWhatsApp, generatePDF, sharePDF, sharePDFViaWhatsApp } from '@/src/utils/sharing';


interface StudentWithBalance extends Student {
  balance: number;
}

export default function GroupDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const groupId = parseInt(params.id as string);
  const [group, setGroup] = useState<Group | null>(null);
  const [students, setStudents] = useState<StudentWithBalance[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<StudentWithBalance[]>([]);
  const [totalBalance, setTotalBalance] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [selectionMode, setSelectionMode] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [groupId])
  );

  const loadData = async () => {
    try {
      const groupData = await getGroupById(groupId);
      if (!groupData) {
        Alert.alert('خطأ', 'لم يتم العثور على المجموعة');
        router.back();
        return;
      }
      setGroup(groupData);

      const studentsData = await getStudentsByGroup(groupId);
      const studentsWithBalances: StudentWithBalance[] = [];
      let total = 0;

      for (const student of studentsData) {
        const balance = await calculateStudentBalance(student.id);
        studentsWithBalances.push({ ...student, balance });
        total += balance;
      }

      setStudents(studentsWithBalances);
      setFilteredStudents(studentsWithBalances);
      setTotalBalance(total);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const applySearch = (query: string) => {
    if (!query.trim()) {
      setFilteredStudents(students);
      return;
    }
    
    const filtered = students.filter(student => 
      student.name.toLowerCase().includes(query.toLowerCase()) ||
      student.grade.toLowerCase().includes(query.toLowerCase())
    );
    setFilteredStudents(filtered);
  };

  useEffect(() => {
    applySearch(searchQuery);
  }, [searchQuery, students]);

  const handleShareGroupReport = async (useSelected: boolean = false) => {
    if (!group) return;

    if (!group.phone) {
      Alert.alert('تنبيه', 'لا يوجد رقم هاتف مسجل لهذه المجموعة.\nيمكنك إضافة رقم من خلال تعديل بيانات المجموعة.');
      return;
    }

    try {
      // استخدام الطلاب المحددين أو جميع الطلاب
      const studentsData = useSelected && selectedStudents.size > 0
        ? students.filter(s => selectedStudents.has(s.id))
        : students;
      
      if (studentsData.length === 0) {
        Alert.alert('تنبيه', 'لا يوجد طلاب لإرسال التقرير');
        return;
      }
      
      const report = await generateGroupReport(group.name, studentsData, group.phone);
      await shareViaWhatsApp(group.phone, report);
    } catch (error) {
      Alert.alert('خطأ', 'فشل في إرسال التقرير عبر واتساب');
    }
  };

  const handleExportGroupPDF = async () => {
    if (!group) return;

    try {
      const studentsData = students.map(s => ({ ...s }));
      const report = await generateGroupReport(group.name, studentsData, group.phone);
      const uri = await generatePDF(report, `تقرير_مجموعة_${group.name}`);
      
      // إذا كان للمجموعة رقم هاتف، إرسال عبر واتساب
      if (group.phone) {
        await sharePDFViaWhatsApp(uri, group.phone);
      } else {
        await sharePDF(uri);
      }
    } catch (error) {
      Alert.alert('خطأ', 'فشل في تصدير التقرير');
    }
  };

  const handleSendIndividualReports = async () => {
    if (students.length === 0) {
      Alert.alert('تنبيه', 'لا يوجد طلاب في المجموعة');
      return;
    }

    const studentsWithPhone = students.filter(s => s.phone);
    
    if (studentsWithPhone.length === 0) {
      Alert.alert('تنبيه', 'لا يوجد طلاب بأرقام هواتف مسجلة في المجموعة');
      return;
    }

    Alert.alert(
      'إرسال تقارير فردية',
      `سيتم إرسال ${studentsWithPhone.length} تقرير فردي عبر واتساب`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'إرسال',
          onPress: async () => {
            let sent = 0;
            let failed = 0;

            for (const student of students) {
              try {
                if (student.phone) {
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

            Alert.alert('اكتمل', `تم إرسال: ${sent}\nفشل: ${failed}`);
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
    const newSelected = new Set(selectedStudents);
    if (newSelected.has(studentId)) {
      newSelected.delete(studentId);
    } else {
      newSelected.add(studentId);
    }
    setSelectedStudents(newSelected);
  };

  const selectAll = () => {
    setSelectedStudents(new Set(students.map(s => s.id)));
  };

  const deselectAll = () => {
    setSelectedStudents(new Set());
  };

  const renderStudent = ({ item }: { item: StudentWithBalance }) => (
    <TouchableOpacity
      style={[
        styles.studentCard,
        selectionMode && selectedStudents.has(item.id) && styles.studentCardSelected
      ]}
      onPress={() => {
        if (selectionMode) {
          toggleStudentSelection(item.id);
        } else {
          router.push('StudentDetails', { studentId: item.id });
        }
      }}
      activeOpacity={0.7}
    >
      {selectionMode && (
        <View style={styles.checkboxContainer}>
          <Text style={styles.checkbox}>
            {selectedStudents.has(item.id) ? '✅' : '⬜'}
          </Text>
        </View>
      )}
      <View style={styles.studentInfo}>
        <View style={styles.studentTextContainer}>
          <Text style={styles.studentName}>{item.name}</Text>
          <Text style={styles.studentDetail}>📚 الصف: {item.grade}</Text>
          <Text style={styles.studentDetail}>💰 السعر: {formatCurrency(item.price)}</Text>
        </View>
        <View style={styles.balanceContainer}>
          <Text style={[styles.balanceAmount, item.balance > 0 ? styles.balancePositive : styles.balanceZero]}>
            {formatCurrency(item.balance)}
          </Text>
          <Text style={styles.balanceLabel}>المستحق</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (!group) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>جاري التحميل...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>📚 تفاصيل المجموعة</Text>
      </View>

      <ScrollView>
        <View style={styles.content}>
          <View style={styles.groupInfoCard}>
            <Text style={styles.groupName}>{group.name}</Text>
            {group.phone && (
              <View style={styles.infoRow}>
                <Text style={styles.infoValue}>{group.phone}</Text>
                <Text style={styles.infoLabel}>📱 رقم الهاتف:</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Text style={styles.infoValue}>{students.length} طالب/ـة</Text>
              <Text style={styles.infoLabel}>👥 عدد الطلاب:</Text>
            </View>
            <View style={styles.totalBalanceCard}>
              <Text style={[styles.totalBalanceAmount, totalBalance > 0 ? styles.balancePositive : styles.balanceZero]}>
                {formatCurrency(totalBalance)}
              </Text>
              <Text style={styles.totalBalanceLabel}>💵 إجمالي المستحقات</Text>
            </View>
          </View>

          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => router.push('EditGroup', { groupId: group.id })}
              activeOpacity={0.7}
            >
              <Text style={styles.editButtonText}>✏️ تعديل المجموعة</Text>
            </TouchableOpacity>
          </View>

          {totalBalance > 0 && (
            <>
              <View style={styles.selectionButtons}>
                <TouchableOpacity
                  style={[styles.selectionModeButton, selectionMode && styles.selectionModeButtonActive]}
                  onPress={toggleSelectionMode}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.selectionModeButtonText, selectionMode && styles.selectionModeButtonTextActive]}>
                    {selectionMode ? '✖️ إلغاء التحديد' : '✓ تحديد طلاب'}
                  </Text>
                </TouchableOpacity>
              </View>

              {selectionMode && (
                <View style={styles.selectionControls}>
                  <TouchableOpacity
                    style={styles.selectAllButton}
                    onPress={selectAll}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.selectAllButtonText}>✓ تحديد الكل</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.deselectAllButton}
                    onPress={deselectAll}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.deselectAllButtonText}>✖️ إلغاء الكل</Text>
                  </TouchableOpacity>
                </View>
              )}

              {!selectionMode && (
                <>
                  <View style={styles.shareActions}>
                    <TouchableOpacity style={styles.whatsappButton} onPress={() => handleShareGroupReport(false)} activeOpacity={0.7}>
                      <Text style={styles.whatsappButtonText}>📱 تقرير جماعي (واتساب)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.pdfButton} onPress={handleExportGroupPDF} activeOpacity={0.7}>
                      <Text style={styles.pdfButtonText}>📄 تقرير جماعي (PDF)</Text>
                    </TouchableOpacity>
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.individualReportsButton} 
                    onPress={handleSendIndividualReports}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.individualReportsButtonText}>
                      📱 إرسال تقارير فردية لكل طالب
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {selectionMode && selectedStudents.size > 0 && (
                <TouchableOpacity
                  style={styles.sendSelectedButton}
                  onPress={() => handleShareGroupReport(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.sendSelectedButtonText}>
                    📱 تقرير جماعي للمحددين ({selectedStudents.size})
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}

          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="🔍 ابحث عن طالب..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor="#9ca3af"
            />
          </View>

          <View style={styles.studentsSection}>
            <Text style={styles.sectionTitle}>📋 الطلاب</Text>
            {filteredStudents.length > 0 ? (
              filteredStudents.map((student) => (
                <View key={student.id}>
                  {renderStudent({ item: student })}
                </View>
              ))
            ) : (
              <Text style={styles.noStudentsText}>
                {searchQuery ? 'لا توجد نتائج للبحث' : 'لا يوجد طلاب في هذه المجموعة'}
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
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
    flexDirection: 'row-reverse',
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: 'bold',
  },
  headerTitle: {
    flex: 1,
    color: '#ffffff',
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  content: {
    padding: 20,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 100,
    fontSize: 20,
    color: '#64748b',
  },
  groupInfoCard: {
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 18,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  groupName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoLabel: {
    fontSize: 19,
    color: '#64748b',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 19,
    color: '#1e293b',
    fontWeight: 'bold',
  },
  totalBalanceCard: {
    backgroundColor: '#f8fafc',
    padding: 20,
    borderRadius: 14,
    marginTop: 16,
    alignItems: 'center',
  },
  totalBalanceAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  totalBalanceLabel: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '600',
  },
  balancePositive: {
    color: '#dc2626',
  },
  balanceZero: {
    color: '#16a34a',
  },
  searchContainer: {
    marginBottom: 16,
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
  actionsContainer: {
    marginBottom: 20,
  },
  editButton: {
    backgroundColor: '#8b5cf6',
    paddingVertical: 18,
    borderRadius: 14,
    elevation: 3,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  shareActions: {
    flexDirection: 'column',
    gap: 12,
    marginBottom: 24,
  },
  whatsappButton: {
    backgroundColor: '#25d366',
    paddingVertical: 18,
    borderRadius: 14,
    elevation: 3,
  },
  whatsappButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  pdfButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 18,
    borderRadius: 14,
    elevation: 3,
  },
  pdfButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  individualReportsButton: {
    backgroundColor: '#8b5cf6',
    paddingVertical: 18,
    borderRadius: 14,
    marginTop: 12,
    marginBottom: 20,
    elevation: 3,
  },
  individualReportsButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  selectionButtons: {
    marginBottom: 12,
  },
  selectionModeButton: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 14,
    borderRadius: 12,
    elevation: 2,
  },
  selectionModeButtonActive: {
    backgroundColor: '#6366f1',
  },
  selectionModeButtonText: {
    color: '#475569',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  selectionModeButtonTextActive: {
    color: '#ffffff',
  },
  selectionControls: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginBottom: 12,
  },
  selectAllButton: {
    flex: 1,
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 10,
  },
  selectAllButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  deselectAllButton: {
    flex: 1,
    backgroundColor: '#ef4444',
    paddingVertical: 12,
    borderRadius: 10,
  },
  deselectAllButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  sendSelectedButton: {
    backgroundColor: '#25d366',
    paddingVertical: 18,
    borderRadius: 14,
    marginBottom: 20,
    elevation: 3,
  },
  sendSelectedButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  checkboxContainer: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 1,
  },
  checkbox: {
    fontSize: 26,
  },
  studentCardSelected: {
    borderRightWidth: 5,
    borderRightColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  studentsSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'right',
  },
  studentCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    marginBottom: 14,
    borderRadius: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    borderRightWidth: 4,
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 6,
  },
  studentDetail: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 4,
  },
  balanceContainer: {
    alignItems: 'flex-start',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 12,
    minWidth: 110,
  },
  balanceAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  balanceLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  noStudentsText: {
    fontSize: 18,
    color: '#94a3b8',
    textAlign: 'center',
    padding: 40,
    fontStyle: 'italic',
  },
});
