import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet, Alert } from 'react-native';
import { formatNumber } from '../utils/numberConverter';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelectDate: (date: string) => void;
  maxDate?: Date;
}

export default function DateWheelPicker({ visible, onClose, onSelectDate, maxDate = new Date() }: Props) {
  const [selectedDay, setSelectedDay] = useState(new Date().getDate());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear + 1];
  
  const months = [
    { value: 1, name: 'يناير' },
    { value: 2, name: 'فبراير' },
    { value: 3, name: 'مارس' },
    { value: 4, name: 'أبريل' },
    { value: 5, name: 'مايو' },
    { value: 6, name: 'يونيو' },
    { value: 7, name: 'يوليو' },
    { value: 8, name: 'أغسطس' },
    { value: 9, name: 'سبتمبر' },
    { value: 10, name: 'أكتوبر' },
    { value: 11, name: 'نوفمبر' },
    { value: 12, name: 'ديسمبر' },
  ];

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month, 0).getDate();
  };

  const days = Array.from({ length: getDaysInMonth(selectedMonth, selectedYear) }, (_, i) => i + 1);

  useEffect(() => {
    // التحقق من أن اليوم المختار صالح للشهر الحالي
    const maxDay = getDaysInMonth(selectedMonth, selectedYear);
    if (selectedDay > maxDay) {
      setSelectedDay(maxDay);
    }
  }, [selectedMonth, selectedYear]);

  const handleConfirm = () => {
    const selectedDate = new Date(selectedYear, selectedMonth - 1, selectedDay);
    
    // التحقق من أن التاريخ لا يتجاوز اليوم الحالي
    if (selectedDate > maxDate) {
      Alert.alert('خطأ', 'لا يمكن اختيار تاريخ في المستقبل');
      return;
    }

    const dateString = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
    onSelectDate(dateString);
    onClose();
  };

  const isDateValid = () => {
    const selectedDate = new Date(selectedYear, selectedMonth - 1, selectedDay);
    return selectedDate <= maxDate;
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>📅 اختر التاريخ</Text>
          </View>

          <View style={styles.wheelContainer}>
            {/* Year Wheel */}
            <View style={styles.wheel}>
              <Text style={styles.wheelLabel}>السنة</Text>
              <ScrollView
                style={styles.wheelScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.wheelScrollContent}
              >
                {years.map((year) => (
                  <TouchableOpacity
                    key={year}
                    style={[
                      styles.wheelItem,
                      selectedYear === year && styles.wheelItemSelected
                    ]}
                    onPress={() => setSelectedYear(year)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.wheelItemText,
                        selectedYear === year && styles.wheelItemTextSelected
                      ]}
                    >
                      {formatNumber(year)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Month Wheel */}
            <View style={styles.wheel}>
              <Text style={styles.wheelLabel}>الشهر</Text>
              <ScrollView
                style={styles.wheelScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.wheelScrollContent}
              >
                {months.map((month) => {
                  // التحقق من أن الشهر صالح
                  const isValidMonth = selectedYear === currentYear 
                    ? month.value <= (maxDate.getMonth() + 1)
                    : true;
                  
                  if (!isValidMonth) return null;

                  return (
                    <TouchableOpacity
                      key={month.value}
                      style={[
                        styles.wheelItem,
                        selectedMonth === month.value && styles.wheelItemSelected
                      ]}
                      onPress={() => setSelectedMonth(month.value)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.wheelItemText,
                          selectedMonth === month.value && styles.wheelItemTextSelected
                        ]}
                      >
                        {month.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Day Wheel */}
            <View style={styles.wheel}>
              <Text style={styles.wheelLabel}>اليوم</Text>
              <ScrollView
                style={styles.wheelScroll}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.wheelScrollContent}
              >
                {days.map((day) => {
                  // التحقق من أن اليوم صالح
                  const isValidDay = selectedYear === currentYear && selectedMonth === (maxDate.getMonth() + 1)
                    ? day <= maxDate.getDate()
                    : true;
                  
                  if (!isValidDay) return null;

                  return (
                    <TouchableOpacity
                      key={day}
                      style={[
                        styles.wheelItem,
                        selectedDay === day && styles.wheelItemSelected
                      ]}
                      onPress={() => setSelectedDay(day)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.wheelItemText,
                          selectedDay === day && styles.wheelItemTextSelected
                        ]}
                      >
                        {formatNumber(day)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>

          <View style={styles.previewContainer}>
            <Text style={styles.previewLabel}>التاريخ المختار:</Text>
            <Text style={styles.previewDate}>
              {formatNumber(selectedDay)} {months[selectedMonth - 1].name} {formatNumber(selectedYear)}
            </Text>
            {!isDateValid() && (
              <Text style={styles.warningText}>⚠️ لا يمكن اختيار تاريخ في المستقبل</Text>
            )}
          </View>

          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={[styles.confirmButton, !isDateValid() && styles.confirmButtonDisabled]}
              onPress={handleConfirm}
              disabled={!isDateValid()}
              activeOpacity={0.7}
            >
              <Text style={styles.confirmButtonText}>✓ تأكيد</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>✕ إلغاء</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    width: '100%',
    maxWidth: 500,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  header: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#6366f1',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 22,
    color: '#ffffff',
    fontWeight: 'bold',
  },
  wheelContainer: {
    flexDirection: 'row-reverse',
    padding: 20,
    gap: 12,
  },
  wheel: {
    flex: 1,
  },
  wheelLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 10,
  },
  wheelScroll: {
    maxHeight: 220,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  wheelScrollContent: {
    padding: 8,
  },
  wheelItem: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 6,
    backgroundColor: '#ffffff',
  },
  wheelItemSelected: {
    backgroundColor: '#6366f1',
    elevation: 2,
  },
  wheelItemText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
  },
  wheelItemTextSelected: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  previewContainer: {
    padding: 20,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: '#e2e8f0',
  },
  previewLabel: {
    fontSize: 15,
    color: '#64748b',
    marginBottom: 6,
  },
  previewDate: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  warningText: {
    fontSize: 14,
    color: '#ef4444',
    marginTop: 8,
    fontWeight: '600',
  },
  buttonsContainer: {
    flexDirection: 'row-reverse',
    padding: 20,
    gap: 12,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#10b981',
    paddingVertical: 18,
    borderRadius: 14,
    elevation: 3,
  },
  confirmButtonDisabled: {
    backgroundColor: '#94a3b8',
    elevation: 0,
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    paddingVertical: 18,
    borderRadius: 14,
    elevation: 2,
  },
  cancelButtonText: {
    color: '#475569',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
