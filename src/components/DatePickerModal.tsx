import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet, I18nManager } from 'react-native';
import { formatNumber } from '../utils/numberConverter';


interface Props {
  visible: boolean;
  onClose: () => void;
  onSelectDate: (date: string, action?: 'present' | 'absent' | 'canceled') => void;
  maxDate?: Date;
}

export default function DatePickerModal({ visible, onClose, onSelectDate, maxDate = new Date() }: Props) {
  const currentYear = maxDate.getFullYear();
  const nextYear = currentYear + 1;
  
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(maxDate.getMonth() + 1);
  const [selectedDay, setSelectedDay] = useState(maxDate.getDate());
  const [selectedAction, setSelectedAction] = useState<'present' | 'absent' | 'canceled' | null>(null);

  const years = [currentYear, nextYear];
  const months = [
    { num: 1, name: 'كانون الثاني' },
    { num: 2, name: 'شباط' },
    { num: 3, name: 'آذار' },
    { num: 4, name: 'نيسان' },
    { num: 5, name: 'أيار' },
    { num: 6, name: 'حزيران' },
    { num: 7, name: 'تموز' },
    { num: 8, name: 'آب' },
    { num: 9, name: 'أيلول' },
    { num: 10, name: 'تشرين الأول' },
    { num: 11, name: 'تشرين الثاني' },
    { num: 12, name: 'كانون الأول' },
  ];
  
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month, 0).getDate();
  };
  
  const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const handleConfirm = () => {
    if (!selectedAction) {
      return;
    }
    
    const date = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
    onSelectDate(date, selectedAction);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>📅 اختر التاريخ والإجراء</Text>
          
          <View style={styles.pickersContainer}>
            <View style={styles.pickerColumn}>
              <Text style={styles.label}>اليوم</Text>
              <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                {days.map((day) => (
                  <TouchableOpacity
                    key={day}
                    style={[styles.pickerItem, selectedDay === day && styles.pickerItemSelected]}
                    onPress={() => setSelectedDay(day)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.pickerText, selectedDay === day && styles.pickerTextSelected]}>
                      {formatNumber(day)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.pickerColumn}>
              <Text style={styles.label}>الشهر</Text>
              <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                {months.map((month) => (
                  <TouchableOpacity
                    key={month.num}
                    style={[styles.pickerItem, selectedMonth === month.num && styles.pickerItemSelected]}
                    onPress={() => setSelectedMonth(month.num)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.pickerText, selectedMonth === month.num && styles.pickerTextSelected]}>
                      {month.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.pickerColumn}>
              <Text style={styles.label}>السنة</Text>
              <ScrollView style={styles.picker} showsVerticalScrollIndicator={false}>
                {years.map((year) => (
                  <TouchableOpacity
                    key={year}
                    style={[styles.pickerItem, selectedYear === year && styles.pickerItemSelected]}
                    onPress={() => setSelectedYear(year)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.pickerText, selectedYear === year && styles.pickerTextSelected]}>
                      {formatNumber(year)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          <View style={styles.actionsContainer}>
            <Text style={styles.actionsLabel}>اختر الإجراء:</Text>
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.actionButton, styles.presentButton, selectedAction === 'present' && styles.actionButtonSelected]}
                onPress={() => setSelectedAction('present')}
                activeOpacity={0.7}
              >
                <Text style={styles.actionButtonText}>✓ حضور</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.absentButton, selectedAction === 'absent' && styles.actionButtonSelected]}
                onPress={() => setSelectedAction('absent')}
                activeOpacity={0.7}
              >
                <Text style={styles.actionButtonText}>✗ غياب</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.canceledButton, selectedAction === 'canceled' && styles.actionButtonSelected]}
                onPress={() => setSelectedAction('canceled')}
                activeOpacity={0.7}
              >
                <Text style={styles.actionButtonText}>○ إلغاء</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.buttonsContainer}>
            <TouchableOpacity 
              style={[styles.confirmButton, !selectedAction && styles.confirmButtonDisabled]} 
              onPress={handleConfirm}
              disabled={!selectedAction}
              activeOpacity={0.7}
            >
              <Text style={styles.confirmButtonText}>✔️ تأكيد</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose} activeOpacity={0.7}>
              <Text style={styles.cancelButtonText}>✖️ إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    width: '92%',
    maxHeight: '85%',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 24,
    color: '#1e293b',
  },
  pickersContainer: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  pickerColumn: {
    flex: 1,
    marginHorizontal: 4,
  },
  label: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
    color: '#475569',
  },
  picker: {
    maxHeight: 180,
    borderRadius: 12,
    backgroundColor: '#f8fafc',
  },
  pickerItem: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 10,
    marginVertical: 2,
    marginHorizontal: 4,
    backgroundColor: '#ffffff',
  },
  pickerItemSelected: {
    backgroundColor: '#6366f1',
  },
  pickerText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#475569',
    fontWeight: '600',
  },
  pickerTextSelected: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  actionsContainer: {
    marginBottom: 24,
  },
  actionsLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
    color: '#1e293b',
  },
  actionButtons: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  actionButtonSelected: {
    borderColor: '#1e293b',
    borderWidth: 3,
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
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  buttonsContainer: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#6366f1',
    paddingVertical: 16,
    borderRadius: 12,
  },
  confirmButtonDisabled: {
    backgroundColor: '#94a3b8',
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    paddingVertical: 16,
    borderRadius: 12,
  },
  cancelButtonText: {
    color: '#475569',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
