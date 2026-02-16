import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, Modal, TextInput, StyleSheet, I18nManager } from 'react-native';
import { getStudentById, deleteStudent } from '../database/students';
import { getStudentAttendance, recordAttendance, deleteAttendance } from '../database/attendance';
import { calculateStudentBalance, zeroOutBalance, getStudentPaymentsHistory, deleteLastPayment, recordPartialPayment } from '../database/payments';
import { Student, Attendance, Payment } from '../types';
import { formatCurrency, formatDate } from '../utils/numberConverter';
import { generateStudentReport } from '../utils/reportGenerator';
import { shareViaWhatsApp, generatePDF, sharePDF, sharePDFViaWhatsApp } from '../utils/sharing';
import DateWheelPicker from '../components/DateWheelPicker';

// RTL is handled in root layout

interface Props {
  navigation: any;
  route: any;
}

export default function StudentDetailsScreen({ navigation, route }: Props) {
  const { studentId } = route.params;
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
      const studentData = await getStudentById(studentId);
      if (!studentData) {
        Alert.alert('خطأ', 'لم يتم العثور على الطالب/ـة');
        navigation.goBack();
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
              
              // تفعيل زر التراجع لمدة 15 ثانية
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
              Alert.alert('نجح', 'تم التراجع بنجاح');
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
    setPaymentAmount('');
    setShowPaymentModal(true);
  };

  const handleConfirmPayment = async () => {
    const amount = Number(paymentAmount);
    
    if (!paymentAmount || isNaN(amount) || amount <= 0) {
      Alert.alert('خطأ', 'الرجاء إدخال مبلغ صحيح');
      return;
    }
    
    if (amount > balance) {
      Alert.alert('خطأ', `المبلغ المدخل أكبر من المستحق (${formatCurrency(balance)})`);
      return;
    }
    
    try {
      const today = new Date().toISOString().split('T')[0];
      await recordPartialPayment(studentId, amount, today);
      setShowPaymentModal(false);
      await loadData();
      
      const remainingBalance = balance - amount;
      if (remainingBalance <= 0) {
        Alert.alert('نجح', 'تم تسديد كامل المستحقات وتصفير سجل الحضور');
      } else {
        Alert.alert('نجح', `تم تسديد ${formatCurrency(amount)}\nالمتبقي: ${formatCurrency(remainingBalance)}`);
      }
    } catch (error) {
      Alert.alert('خطأ', 'فشل في تسجيل الدفعة');
    }
  };

  const handleShareWhatsApp = async () => {
    if (!student) return;

    if (!student.phone) {
      Alert.alert('تنبيه', 'لا يوجد رقم هاتف مسجل لهذا الطالب/ـة');
      return;
    }

    try {
      const report = await generateStudentReport(student);
      await shareViaWhatsApp(student.phone, report);
    } catch (error) {
      Alert.alert('خطأ', 'فشل في إرسال التقرير عبر واتساب');
    }
  };

  const handleExportPDF = async () => {
    if (!student) return;

    try {
      const report = await generateStudentReport(student);
      const uri = await generatePDF(report, `تقرير_${student.name}`);
      
      // إذا كان لدى الطالب رقم هاتف، إرسال عبر واتساب
      if (student.phone) {
        await sharePDFViaWhatsApp(uri, student.phone);
      } else {
        await sharePDF(uri);
      }
    } catch (error) {
      Alert.alert('خطأ', 'فشل في تصدير التقرير');
    }
  };

  const handleDeleteStudent = () => {
    Alert.alert(
      'تأكيد الحذف',
      `هل أنت متأكد من حذف ${student?.name}؟\nسيتم حذف جميع السجلات المرتبطة بهذا الطالب/ـة.`,
      [
        { text: 'إلغاء', style: 'cancel' },
        {
          text: 'حذف',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteStudent(studentId);
              Alert.alert('نجح', 'تم حذف الطالب/ـة بنجاح', [
                { text: 'موافق', onPress: () => navigation.goBack() }
              ]);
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

  const totalPayments = paymentsHistory.reduce((sum, p) => sum + p.amount, 0);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>📋 تفاصيل الطالب/ـة</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.studentInfoCard}>
          <Text style={styles.studentName}>{student.name}</Text>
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
          <View style={styles.balanceCard}>
            <Text style={[styles.balanceAmount, balance > 0 ? styles.balancePositive : styles.balanceZero]}>
              {formatCurrency(balance)}
            </Text>
            <Text style={styles.balanceLabel}>💵 المستحق الكلي</Text>
          </View>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => navigation.navigate('EditStudent', { studentId: student.id })}
            activeOpacity={0.7}
          >
            <Text style={styles.editButtonText}>✏️ تعديل البيانات</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)} activeOpacity={0.7}>
            <Text style={styles.dateButtonText}>📅 اختيار تاريخ آخر</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.attendanceButtons}>
          <TouchableOpacity
            style={[styles.attendanceButton, styles.presentButton]}
            onPress={() => handleRecordAttendance('present')}
            activeOpacity={0.7}
          >
            <Text style={styles.attendanceButtonText}>✓ حضور</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.attendanceButton, styles.absentButton]}
            onPress={() => handleRecordAttendance('absent')}
            activeOpacity={0.7}
          >
            <Text style={styles.attendanceButtonText}>✗ غياب</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.attendanceButton, styles.canceledButton]}
            onPress={() => handleRecordAttendance('canceled')}
            activeOpacity={0.7}
          >
            <Text style={styles.attendanceButtonText}>○ إلغاء</Text>
          </TouchableOpacity>
        </View>

        {balance > 0 && (
          <View style={styles.paymentActions}>
            <View style={styles.paymentButtonsRow}>
              <TouchableOpacity 
                style={styles.partialPaymentButton} 
                onPress={handlePartialPayment}
                activeOpacity={0.7}
              >
                <Text style={styles.partialPaymentButtonText}>💵 تسديد مستحقات</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.zeroButton} 
                onPress={handleZeroOutBalance}
                activeOpacity={0.7}
              >
                <Text style={styles.zeroButtonText}>💳 تصفير الرصيد</Text>
              </TouchableOpacity>
            </View>
            
            {canUndo && (
              <TouchableOpacity style={styles.undoButton} onPress={handleUndo} activeOpacity={0.7}>
                <Text style={styles.undoButtonText}>↶ تراجع عن التصفير (15 ثانية)</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <View style={styles.shareActions}>
          <TouchableOpacity style={styles.whatsappButton} onPress={handleShareWhatsApp} activeOpacity={0.7}>
            <Text style={styles.whatsappButtonText}>📱 واتساب</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.pdfButton} onPress={handleExportPDF} activeOpacity={0.7}>
            <Text style={styles.pdfButtonText}>📄 PDF</Text>
          </TouchableOpacity>
        </View>

        {/* سجل الدفعات المالية */}
        <View style={styles.paymentsSection}>
          <Text style={styles.sectionTitle}>💰 سجل الدفعات المالية</Text>
          {paymentsHistory.length > 0 ? (
            <>
              {paymentsHistory.map((payment) => (
                <View key={payment.id} style={styles.paymentCard}>
                  <View style={styles.paymentInfo}>
                    <Text style={styles.paymentDate}>{formatDate(payment.date)}</Text>
                    <Text style={styles.paymentAmount}>{formatCurrency(payment.amount)}</Text>
                  </View>
                  {payment.note && (
                    <Text style={styles.paymentNote}>📝 {payment.note}</Text>
                  )}
                </View>
              ))}
              <View style={styles.paymentTotal}>
                <Text style={styles.paymentTotalLabel}>إجمالي المبالغ المستلمة:</Text>
                <Text style={styles.paymentTotalAmount}>
                  {formatCurrency(totalPayments)}
                </Text>
              </View>
            </>
          ) : (
            <Text style={styles.noPaymentsText}>لا توجد دفعات مسجلة</Text>
          )}
        </View>

        {/* سجل الحضور */}
        <View style={styles.attendanceList}>
          <Text style={styles.sectionTitle}>📊 سجل الحضور</Text>
          {attendance.length > 0 ? (
            attendance.map((att) => (
              <TouchableOpacity
                key={att.id}
                style={[
                  styles.attendanceItem,
                  att.status === 'present' && styles.attendanceItemPresent,
                  att.status === 'absent' && styles.attendanceItemAbsent,
                  att.status === 'canceled' && styles.attendanceItemCanceled,
                ]}
                onLongPress={() => handleDeleteAttendance(att.id)}
                activeOpacity={0.7}
              >
                <View style={styles.attendanceInfo}>
                  <Text style={styles.attendanceDate}>{formatDate(att.date)}</Text>
                  <Text style={styles.attendanceStatus}>
                    {att.status === 'present' ? '✓ حضور' : att.status === 'absent' ? '✗ غياب' : '○ إلغاء'}
                  </Text>
                  <Text style={styles.attendancePrice}>{formatCurrency(att.price)}</Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <Text style={styles.noAttendanceText}>لا يوجد سجل حضور</Text>
          )}
        </View>

        <TouchableOpacity style={styles.deleteButton} onPress={handleDeleteStudent} activeOpacity={0.7}>
          <Text style={styles.deleteButtonText}>🗑️ حذف الطالب/ـة</Text>
        </TouchableOpacity>
      </View>

      <DateWheelPicker
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        maxDate={new Date()}
        onSelectDate={(date) => {
          setShowDatePicker(false);
          Alert.alert(
            'تسجيل الحضور',
            `التاريخ: ${formatDate(date)}`,
            [
              { text: 'خروج', style: 'cancel' },
              { text: '✓ حضور', onPress: () => handleRecordAttendance('present', date) },
              { text: '✗ غياب', onPress: () => handleRecordAttendance('absent', date) },
              { text: '○ إلغاء الدرس', onPress: () => handleRecordAttendance('canceled', date) },
            ]
          );
        }}
      />

      <Modal
        visible={showPaymentModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPaymentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>تسديد مستحقات</Text>
            <Text style={styles.modalBalance}>
              المستحق الكلي: {formatCurrency(balance)}
            </Text>
            
            <Text style={styles.modalLabel}>أدخل المبلغ المراد تسديده:</Text>
            <TextInput
              style={styles.modalInput}
              value={paymentAmount}
              onChangeText={setPaymentAmount}
              keyboardType="numeric"
              placeholder="مثال: 50000"
              placeholderTextColor="#94a3b8"
              autoFocus
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowPaymentModal(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.modalCancelButtonText}>إلغاء</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={handleConfirmPayment}
                activeOpacity={0.7}
              >
                <Text style={styles.modalConfirmButtonText}>تسديد</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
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
    fontSize: 26,
    fontWeight: 'bold',
  },
  headerTitle: {
    flex: 1,
    color: '#ffffff',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  content: {
    padding: 20,
  },
  loadingText: {
    textAlign: 'center',
    marginTop: 100,
    fontSize: 19,
    color: '#64748b',
  },
  studentInfoCard: {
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
  studentName: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingVertical: 10,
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
    backgroundColor: '#f8fafc',
    padding: 20,
    borderRadius: 14,
    marginTop: 16,
    alignItems: 'center',
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  balancePositive: {
    color: '#dc2626',
  },
  balanceZero: {
    color: '#16a34a',
  },
  balanceLabel: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '600',
  },
  actionsContainer: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginBottom: 20,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#8b5cf6',
    paddingVertical: 16,
    borderRadius: 14,
    elevation: 3,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  dateButton: {
    flex: 1,
    backgroundColor: '#0ea5e9',
    paddingVertical: 16,
    borderRadius: 14,
    elevation: 3,
  },
  dateButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  attendanceButtons: {
    flexDirection: 'row-reverse',
    gap: 10,
    marginBottom: 20,
  },
  attendanceButton: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 14,
    elevation: 4,
  },
  presentButton: {
    backgroundColor: '#10b981',
  },
  absentButton: {
    backgroundColor: '#ef4444',
  },
  canceledButton: {
    backgroundColor: '#64748b',
  },
  attendanceButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  paymentActions: {
    marginBottom: 20,
    gap: 12,
  },
  paymentButtonsRow: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginBottom: 12,
  },
  partialPaymentButton: {
    flex: 1,
    backgroundColor: '#3b82f6',
    paddingVertical: 18,
    borderRadius: 14,
    elevation: 3,
  },
  partialPaymentButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  zeroButton: {
    flex: 1,
    backgroundColor: '#f59e0b',
    paddingVertical: 18,
    borderRadius: 14,
    elevation: 3,
  },
  zeroButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  undoButton: {
    backgroundColor: '#ef4444',
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 3,
  },
  undoButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  shareActions: {
    flexDirection: 'row-reverse',
    gap: 12,
    marginBottom: 24,
  },
  whatsappButton: {
    flex: 1,
    backgroundColor: '#25d366',
    paddingVertical: 16,
    borderRadius: 14,
    elevation: 3,
  },
  whatsappButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  pdfButton: {
    flex: 1,
    backgroundColor: '#dc2626',
    paddingVertical: 16,
    borderRadius: 14,
    elevation: 3,
  },
  pdfButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  paymentsSection: {
    marginBottom: 24,
  },
  paymentCard: {
    backgroundColor: '#f0fdf4',
    padding: 18,
    borderRadius: 14,
    marginBottom: 12,
    borderRightWidth: 4,
    borderRightColor: '#10b981',
    elevation: 2,
  },
  paymentInfo: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  paymentDate: {
    fontSize: 17,
    color: '#065f46',
    fontWeight: '600',
  },
  paymentAmount: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#047857',
  },
  paymentNote: {
    fontSize: 15,
    color: '#059669',
    fontStyle: 'italic',
    textAlign: 'right',
  },
  paymentTotal: {
    backgroundColor: '#dcfce7',
    padding: 18,
    borderRadius: 14,
    marginTop: 12,
    borderWidth: 2,
    borderColor: '#10b981',
  },
  paymentTotalLabel: {
    fontSize: 17,
    color: '#065f46',
    textAlign: 'center',
    marginBottom: 8,
  },
  paymentTotalAmount: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#047857',
    textAlign: 'center',
  },
  noPaymentsText: {
    fontSize: 17,
    color: '#94a3b8',
    textAlign: 'center',
    padding: 40,
    fontStyle: 'italic',
  },
  attendanceList: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
    textAlign: 'right',
  },
  attendanceItem: {
    padding: 18,
    borderRadius: 14,
    marginBottom: 12,
    elevation: 2,
  },
  attendanceItemPresent: {
    backgroundColor: '#d1fae5',
    borderRightWidth: 5,
    borderRightColor: '#10b981',
  },
  attendanceItemAbsent: {
    backgroundColor: '#fee2e2',
    borderRightWidth: 5,
    borderRightColor: '#ef4444',
  },
  attendanceItemCanceled: {
    backgroundColor: '#f1f5f9',
    borderRightWidth: 5,
    borderRightColor: '#64748b',
  },
  attendanceInfo: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  attendanceDate: {
    fontSize: 17,
    color: '#1e293b',
    fontWeight: '600',
  },
  attendanceStatus: {
    fontSize: 17,
    fontWeight: 'bold',
  },
  attendancePrice: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  noAttendanceText: {
    fontSize: 17,
    color: '#94a3b8',
    textAlign: 'center',
    padding: 40,
    fontStyle: 'italic',
  },
  deleteButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 18,
    borderRadius: 14,
    marginTop: 20,
    marginBottom: 40,
    elevation: 3,
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalBalance: {
    fontSize: 20,
    color: '#dc2626',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 24,
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 12,
  },
  modalLabel: {
    fontSize: 18,
    color: '#64748b',
    marginBottom: 12,
    textAlign: 'right',
  },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    padding: 16,
    fontSize: 20,
    textAlign: 'right',
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: '#64748b',
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 3,
  },
  modalCancelButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  modalConfirmButton: {
    flex: 1,
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 3,
  },
  modalConfirmButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
