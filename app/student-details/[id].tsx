import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, Modal, TextInput, StyleSheet, I18nManager } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { getStudentById, deleteStudent } from '@/src/database/students';
import { getStudentAttendance, recordAttendance, deleteAttendance } from '@/src/database/attendance';
import { calculateStudentBalance, zeroOutBalance, getStudentPaymentsHistory, deleteLastPayment, recordPartialPayment } from '@/src/database/payments';
import { Student, Attendance, Payment } from '@/src/types';
import { formatCurrency, formatDate } from '@/src/utils/numberConverter';
import { generateStudentReport } from '@/src/utils/reportGenerator';
import { shareViaWhatsApp, generatePDF, sharePDF, sharePDFViaWhatsApp } from '@/src/utils/sharing';
import DateWheelPicker from '@/src/components/DateWheelPicker';

export default function StudentDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const studentId = parseInt(params.id as string);

  const [student, setStudent] = useState<Student | null>(null);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [balance, setBalance] = useState(0);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [paymentsHistory, setPaymentsHistory] = useState<Payment[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [undoTimer, setUndoTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');

  useEffect(() => {
    if (studentId) {
      loadData();
    }
  }, [studentId]);

  useFocusEffect(
    React.useCallback(() => {
      if (studentId) {
        loadData();
      }
    }, [studentId])
  );

  const loadData = async () => {
    try {
      const studentData = await getStudentById(studentId);
      if (!studentData) {
        Alert.alert('خطأ', 'لم يتم العثور على الطالب/ـة');
        router.back();
        return;
      }
      setStudent(studentData);

      const attendanceData = await getStudentAttendance(studentId, true);
      setAttendance(attendanceData);

      const bal = await calculateStudentBalance(studentId);
      setBalance(bal);

      const payments = await getStudentPaymentsHistory(studentId);
      setPaymentsHistory(payments);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleRecordAttendance = async (status: 'present' | 'absent' | 'canceled', selectedDate?: string) => {
    if (!student) return;

    const date = selectedDate || new Date().toISOString().split('T')[0];
    const price = status === 'present' ? student.price : 0;

    try {
      await recordAttendance(studentId, date, status, price);
      await loadData();
      
      let message = 'تم تسجيل الحضور بنجاح';
      if (status === 'absent') {
        message = 'تم تسجيل الغياب بنجاح';
      } else if (status === 'canceled') {
        message = 'تم إلغاء الدرس بنجاح';
      }
      
      Alert.alert('نجح', message);
    } catch (error: any) {
      Alert.alert('خطأ', error.message || 'فشل في تسجيل الحضور');
    }
  };

  const handleDeleteAttendance = (attendanceId: number) => {
    Alert.alert(
      'تأكيد الحذف',
      'هل أنت متأكد من حذف هذا السجل؟',
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAttendance(attendanceId);
              await loadData();
              Alert.alert('نجح', 'تم حذف السجل بنجاح');
            } catch (error) {
              Alert.alert('خطأ', 'فشل في حذف السجل');
            }
          }
        }
      ]
    );
  };

  const handleZeroOutBalance = async () => {
    if (!student) return;

    Alert.alert(
      'تصفير الرصيد',
      `هل تريد تصفير رصيد ${student.name}؟\nالمبلغ: ${formatCurrency(balance)}`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'تصفير',
          onPress: async () => {
            try {
              await zeroOutBalance(studentId);
              
              setCanUndo(true);
              const timer = setTimeout(() => {
                setCanUndo(false);
              }, 15000);
              setUndoTimer(timer);

              await loadData();
              Alert.alert('نجح', 'تم تصفير الرصيد بنجاح');
            } catch (error) {
              Alert.alert('خطأ', 'فشل في تصفير الرصيد');
            }
          }
        }
      ]
    );
  };

  const handleUndo = async () => {
    Alert.alert(
      'تراجع عن التصفير',
      'هل تريد التراجع عن عملية التصفير؟',
      [
        { text: 'لا', style: 'cancel' },
        {
          text: 'نعم، تراجع',
          onPress: async () => {
            try {
              await deleteLastPayment(studentId);
              if (undoTimer) {
                clearTimeout(undoTimer);
              }
              setCanUndo(false);
              await loadData();
              Alert.alert('نجح', 'تم التراجع عن التصفير');
            } catch (error) {
              Alert.alert('خطأ', 'فشل في التراجع');
            }
          }
        }
      ]
    );
  };

  const handlePartialPayment = async () => {
    if (!student) return;

    const amount = Number(paymentAmount);
    
    if (!paymentAmount.trim() || isNaN(amount) || amount <= 0) {
      Alert.alert('خطأ', 'الرجاء إدخال مبلغ صحيح');
      return;
    }

    if (amount > balance) {
      Alert.alert('خطأ', 'المبلغ المدخل أكبر من المبلغ المستحق');
      return;
    }

    try {
      await recordPartialPayment(studentId, amount);
      setShowPaymentModal(false);
      setPaymentAmount('');
      await loadData();
      Alert.alert('نجح', 'تم تسجيل الدفعة بنجاح');
    } catch (error) {
      Alert.alert('خطأ', 'فشل في تسجيل الدفعة');
    }
  };

  const handleGenerateReport = async () => {
    if (!student) return;

    try {
      const report = await generateStudentReport(student, attendance, balance);
      const pdfUri = await generatePDF(report, `تقرير_${student.name}`);
      
      Alert.alert(
        'تم إنشاء التقرير',
        'اختر طريقة المشاركة',
        [
          {
            text: 'إلغاء',
            style: 'cancel'
          },
          {
            text: 'واتساب',
            onPress: async () => {
              try {
                await sharePDFViaWhatsApp(pdfUri, student.phone || undefined);
              } catch (error) {
                Alert.alert('خطأ', 'فشلت مشاركة التقرير عبر واتساب');
              }
            }
          },
          {
            text: 'مشاركة',
            onPress: async () => {
              try {
                await sharePDF(pdfUri);
              } catch (error) {
                Alert.alert('خطأ', 'فشلت مشاركة التقرير');
              }
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error generating report:', error);
      Alert.alert('خطأ', 'فشل في إنشاء التقرير');
    }
  };

  const handleDeleteStudent = () => {
    if (!student) return;

    Alert.alert(
      'حذف الطالب/ـة',
      `هل أنت متأكد من حذف ${student.name}؟ سيتم حذف جميع البيانات المرتبطة.`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteStudent(studentId);
              router.back();
              Alert.alert('نجح', 'تم حذف الطالب/ـة بنجاح');
            } catch (error) {
              Alert.alert('خطأ', 'فشل في حذف الطالب/ـة');
            }
          }
        }
      ]
    );
  };

  if (!student) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>جاري التحميل...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Text style={styles.backButtonText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{student.name}</Text>
            <TouchableOpacity 
              onPress={() => router.push(`/edit-student/${studentId}` as any)}
              style={styles.editButton}
            >
              <Text style={styles.editButtonText}>✏️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Student Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>معلومات الطالب/ـة</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoValue}>{student.grade}</Text>
            <Text style={styles.infoLabel}>📚 الصف:</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoValue}>{formatCurrency(student.price)}</Text>
            <Text style={styles.infoLabel}>💰 السعر:</Text>
          </View>
          {student.phone && (
            <View style={styles.infoRow}>
              <Text style={styles.infoValue}>{student.phone}</Text>
              <Text style={styles.infoLabel}>📱 الهاتف:</Text>
            </View>
          )}
        </View>

        {/* Balance Card */}
        <View style={[styles.balanceCard, balance > 0 ? styles.balanceCardPositive : styles.balanceCardZero]}>
          <Text style={styles.balanceLabel}>المبلغ المستحق</Text>
          <Text style={[styles.balanceAmount, balance > 0 ? styles.balanceAmountPositive : styles.balanceAmountZero]}>
            {formatCurrency(balance)}
          </Text>
          
          {balance > 0 && (
            <View style={styles.balanceActions}>
              <TouchableOpacity 
                style={styles.balanceActionButton}
                onPress={() => setShowPaymentModal(true)}
              >
                <Text style={styles.balanceActionButtonText}>دفعة جزئية</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.balanceActionButton, styles.balanceActionButtonPrimary]}
                onPress={handleZeroOutBalance}
              >
                <Text style={[styles.balanceActionButtonText, styles.balanceActionButtonTextPrimary]}>
                  تصفير الرصيد
                </Text>
              </TouchableOpacity>
            </View>
          )}
          
          {canUndo && (
            <TouchableOpacity style={styles.undoButton} onPress={handleUndo}>
              <Text style={styles.undoButtonText}>↶ تراجع عن التصفير</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Attendance Actions */}
        <View style={styles.actionCard}>
          <Text style={styles.actionCardTitle}>تسجيل الحضور</Text>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.actionButtonPresent]}
              onPress={() => handleRecordAttendance('present')}
            >
              <Text style={styles.actionButtonText}>✓ حاضر</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.actionButtonAbsent]}
              onPress={() => handleRecordAttendance('absent')}
            >
              <Text style={styles.actionButtonText}>✗ غائب</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.actionButtonCanceled]}
              onPress={() => handleRecordAttendance('canceled')}
            >
              <Text style={styles.actionButtonText}>⊗ إلغاء</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.customDateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.customDateButtonText}>📅 تحديد تاريخ مخصص</Text>
          </TouchableOpacity>
        </View>

        {/* Attendance History */}
        <View style={styles.historyCard}>
          <Text style={styles.historyTitle}>سجل الحضور ({attendance.length})</Text>
          {attendance.length === 0 ? (
            <Text style={styles.emptyText}>لا يوجد سجل حضور</Text>
          ) : (
            attendance.map((record) => (
              <View key={record.id} style={styles.attendanceItem}>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteAttendance(record.id)}
                >
                  <Text style={styles.deleteButtonText}>🗑</Text>
                </TouchableOpacity>
                <View style={styles.attendanceInfo}>
                  <Text style={styles.attendanceDate}>{formatDate(record.date)}</Text>
                  <View style={[
                    styles.statusBadge,
                    record.status === 'present' && styles.statusBadgePresent,
                    record.status === 'absent' && styles.statusBadgeAbsent,
                    record.status === 'canceled' && styles.statusBadgeCanceled
                  ]}>
                    <Text style={styles.statusText}>
                      {record.status === 'present' ? 'حاضر' : 
                       record.status === 'absent' ? 'غائب' : 'ملغى'}
                    </Text>
                  </View>
                  {record.status === 'present' && (
                    <Text style={styles.attendancePrice}>{formatCurrency(record.price)}</Text>
                  )}
                </View>
              </View>
            ))
          )}
        </View>

        {/* Payments History */}
        {paymentsHistory.length > 0 && (
          <View style={styles.historyCard}>
            <Text style={styles.historyTitle}>سجل الدفعات ({paymentsHistory.length})</Text>
            {paymentsHistory.map((payment) => (
              <View key={payment.id} style={styles.paymentItem}>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentDate}>{formatDate(payment.date)}</Text>
                  <Text style={styles.paymentAmount}>{formatCurrency(payment.amount)}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Actions */}
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={styles.reportButton}
            onPress={handleGenerateReport}
          >
            <Text style={styles.reportButtonText}>📊 إنشاء تقرير</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteStudentButton}
            onPress={handleDeleteStudent}
          >
            <Text style={styles.deleteStudentButtonText}>🗑 حذف الطالب/ـة</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Date Picker Modal */}
      <DateWheelPicker
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelectDate={(date) => {
          setShowDatePicker(false);
          Alert.alert(
            'تسجيل الحضور',
            `حدد حالة الحضور لتاريخ ${formatDate(date)}`,
            [
              { text: 'إلغاء', style: 'cancel' },
              { text: 'حاضر', onPress: () => handleRecordAttendance('present', date) },
              { text: 'غائب', onPress: () => handleRecordAttendance('absent', date) },
              { text: 'ملغى', onPress: () => handleRecordAttendance('canceled', date) }
            ]
          );
        }}
      />

      {/* Partial Payment Modal */}
      <Modal
        visible={showPaymentModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>دفعة جزئية</Text>
            <Text style={styles.modalSubtitle}>
              المبلغ المستحق: {formatCurrency(balance)}
            </Text>
            <TextInput
              style={styles.modalInput}
              placeholder="أدخل المبلغ"
              keyboardType="numeric"
              value={paymentAmount}
              onChangeText={setPaymentAmount}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={() => {
                  setShowPaymentModal(false);
                  setPaymentAmount('');
                }}
              >
                <Text style={styles.modalButtonText}>إلغاء</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButtonConfirm}
                onPress={handlePartialPayment}
              >
                <Text style={styles.modalButtonTextConfirm}>تأكيد</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  scrollView: {
    flex: 1,
  },
  loadingText: {
    fontSize: 20,
    textAlign: 'center',
    marginTop: 100,
    color: '#64748b',
  },
  header: {
    backgroundColor: '#6366f1',
    paddingTop: 50,
    paddingBottom: 24,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    flex: 1,
  },
  editButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButtonText: {
    fontSize: 20,
  },
  infoCard: {
    backgroundColor: '#ffffff',
    margin: 16,
    padding: 20,
    borderRadius: 18,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  infoTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'right',
  },
  infoRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoLabel: {
    fontSize: 18,
    color: '#64748b',
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 18,
    color: '#1e293b',
    fontWeight: 'bold',
  },
  balanceCard: {
    margin: 16,
    marginTop: 0,
    padding: 24,
    borderRadius: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
  },
  balanceCardPositive: {
    backgroundColor: '#fee2e2',
    borderWidth: 2,
    borderColor: '#dc2626',
  },
  balanceCardZero: {
    backgroundColor: '#dcfce7',
    borderWidth: 2,
    borderColor: '#16a34a',
  },
  balanceLabel: {
    fontSize: 18,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '600',
  },
  balanceAmount: {
    fontSize: 42,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  balanceAmountPositive: {
    color: '#dc2626',
  },
  balanceAmountZero: {
    color: '#16a34a',
  },
  balanceActions: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  balanceActionButton: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  balanceActionButtonPrimary: {
    backgroundColor: '#6366f1',
    borderColor: '#6366f1',
  },
  balanceActionButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#475569',
  },
  balanceActionButtonTextPrimary: {
    color: '#ffffff',
  },
  undoButton: {
    marginTop: 12,
    backgroundColor: '#fbbf24',
    paddingVertical: 14,
    borderRadius: 12,
  },
  undoButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#ffffff',
  },
  actionCard: {
    backgroundColor: '#ffffff',
    margin: 16,
    marginTop: 0,
    padding: 20,
    borderRadius: 18,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  actionCardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'right',
  },
  actionButtons: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginBottom: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 2,
  },
  actionButtonPresent: {
    backgroundColor: '#22c55e',
  },
  actionButtonAbsent: {
    backgroundColor: '#ef4444',
  },
  actionButtonCanceled: {
    backgroundColor: '#94a3b8',
  },
  actionButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#ffffff',
  },
  customDateButton: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  customDateButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#475569',
  },
  historyCard: {
    backgroundColor: '#ffffff',
    margin: 16,
    marginTop: 0,
    padding: 20,
    borderRadius: 18,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  historyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'right',
  },
  emptyText: {
    fontSize: 18,
    color: '#94a3b8',
    textAlign: 'center',
    paddingVertical: 20,
  },
  attendanceItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  deleteButton: {
    padding: 8,
  },
  deleteButtonText: {
    fontSize: 20,
  },
  attendanceInfo: {
    flex: 1,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  attendanceDate: {
    fontSize: 17,
    color: '#1e293b',
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statusBadgePresent: {
    backgroundColor: '#dcfce7',
  },
  statusBadgeAbsent: {
    backgroundColor: '#fee2e2',
  },
  statusBadgeCanceled: {
    backgroundColor: '#f1f5f9',
  },
  statusText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  attendancePrice: {
    fontSize: 17,
    color: '#16a34a',
    fontWeight: 'bold',
  },
  paymentItem: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  paymentInfo: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentDate: {
    fontSize: 17,
    color: '#1e293b',
    fontWeight: '600',
  },
  paymentAmount: {
    fontSize: 18,
    color: '#16a34a',
    fontWeight: 'bold',
  },
  bottomActions: {
    margin: 16,
    marginTop: 0,
    gap: 12,
    paddingBottom: 24,
  },
  reportButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 3,
  },
  reportButtonText: {
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#ffffff',
  },
  deleteStudentButton: {
    backgroundColor: '#ef4444',
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 3,
  },
  deleteStudentButtonText: {
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#ffffff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 12,
  },
  modalSubtitle: {
    fontSize: 18,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalInput: {
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  modalButtons: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  modalButtonCancel: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    paddingVertical: 14,
    borderRadius: 12,
  },
  modalButtonConfirm: {
    flex: 1,
    backgroundColor: '#6366f1',
    paddingVertical: 14,
    borderRadius: 12,
  },
  modalButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#475569',
  },
  modalButtonTextConfirm: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#ffffff',
  },
});
