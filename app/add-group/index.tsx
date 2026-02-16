import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet, I18nManager } from 'react-native';
import { useRouter } from 'expo-router';
import { createGroup } from '@/src/database/groups';
import CountryPickerModal, { Country, COUNTRIES } from '@/src/components/CountryPickerModal';
import { validatePhoneNumber } from '@/src/utils/phoneValidation';


export default function AddGroupScreen() {
  const router = useRouter();
  const [groupName, setGroupName] = useState('');
  const [groupPhone, setGroupPhone] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  const handleSubmit = async () => {
    if (!groupName.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال اسم المجموعة');
      return;
    }

    // التحقق من صحة رقم الهاتف
    if (groupPhone.trim()) {
      const validation = validatePhoneNumber(groupPhone.trim(), selectedCountry.dialCode);
      if (!validation.isValid) {
        Alert.alert('خطأ في رقم الهاتف', validation.error || 'رقم الهاتف غير صحيح');
        return;
      }
    }

    try {
      let fullPhone = null;
      if (groupPhone.trim()) {
        const validation = validatePhoneNumber(groupPhone.trim(), selectedCountry.dialCode);
        fullPhone = `${selectedCountry.dialCode}${validation.formattedNumber}`;
      }
        
      await createGroup(groupName.trim(), fullPhone);
      
      Alert.alert('نجح', 'تم إنشاء المجموعة بنجاح', [
        {
          text: 'موافق',
          onPress: () => router.back()
        }
      ]);
    } catch (error) {
      console.error('Error creating group:', error);
      Alert.alert('خطأ', 'فشل في إنشاء المجموعة');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>➕ إضافة مجموعة جديدة</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>👥 اسم المجموعة *</Text>
          <TextInput
            style={styles.input}
            value={groupName}
            onChangeText={setGroupName}
            placeholder="مثال: مجموعة التاسع مساءً"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>📱 رقم هاتف المجموعة (اختياري)</Text>
          <Text style={styles.hint}>
            يُستخدم لإرسال التقارير الجماعية لجميع طلاب المجموعة
          </Text>
          
          <View style={styles.phoneContainer}>
            <TextInput
              style={styles.phoneInput}
              value={groupPhone}
              onChangeText={setGroupPhone}
              placeholder="933445566"
              keyboardType="phone-pad"
              placeholderTextColor="#94a3b8"
            />
            <TouchableOpacity
              style={styles.countryButton}
              onPress={() => setShowCountryPicker(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.countryFlag}>{selectedCountry.flag}</Text>
              <Text style={styles.countryCode}>{selectedCountry.dialCode}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>ℹ️</Text>
          <Text style={styles.infoText}>
            سيتم إرسال تقرير جماعي يحتوي على معلومات جميع طلاب المجموعة إلى رقم الهاتف المسجل
          </Text>
        </View>

        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSubmit}
            activeOpacity={0.7}
          >
            <Text style={styles.saveButtonText}>💾 حفظ المجموعة</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            activeOpacity={0.7}
          >
            <Text style={styles.cancelButtonText}>✖️ إلغاء</Text>
          </TouchableOpacity>
        </View>
      </View>
      
      <CountryPickerModal
        visible={showCountryPicker}
        onClose={() => setShowCountryPicker(false)}
        onSelect={setSelectedCountry}
        selectedCountry={selectedCountry}
      />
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
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 10,
    textAlign: 'right',
  },
  hint: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 12,
    textAlign: 'right',
    fontStyle: 'italic',
    lineHeight: 22,
  },
  input: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 14,
    fontSize: 20,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    textAlign: 'right',
    minHeight: 60,
  },
  phoneContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  phoneInput: {
    flex: 1,
    padding: 20,
    fontSize: 20,
    textAlign: 'right',
  },
  countryButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
    backgroundColor: '#f8fafc',
    borderLeftWidth: 2,
    borderLeftColor: '#e2e8f0',
    gap: 8,
  },
  countryFlag: {
    fontSize: 28,
  },
  countryCode: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  infoCard: {
    backgroundColor: '#dbeafe',
    padding: 18,
    borderRadius: 14,
    borderRightWidth: 4,
    borderRightColor: '#6366f1',
    marginBottom: 24,
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoIcon: {
    fontSize: 26,
  },
  infoText: {
    flex: 1,
    fontSize: 16,
    color: '#1e40af',
    textAlign: 'right',
    lineHeight: 24,
  },
  buttonsContainer: {
    marginTop: 24,
    gap: 14,
  },
  saveButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 20,
    borderRadius: 14,
    elevation: 4,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 21,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#e2e8f0',
    paddingVertical: 20,
    borderRadius: 14,
    elevation: 2,
  },
  cancelButtonText: {
    color: '#475569',
    fontSize: 21,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
