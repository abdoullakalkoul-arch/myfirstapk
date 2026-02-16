import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet, I18nManager } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { getGroupById, updateGroup } from '@/src/database/groups';
import CountryPickerModal, { Country, COUNTRIES } from '@/src/components/CountryPickerModal';
import { validatePhoneNumber } from '@/src/utils/phoneValidation';


export default function EditGroupScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const groupId = parseInt(params.id as string);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const group = await getGroupById(groupId);
      if (group) {
        setName(group.name);
        if (group.phone) {
          const matchedCountry = COUNTRIES.find(c => group.phone?.startsWith(c.dialCode));
          if (matchedCountry) {
            setSelectedCountry(matchedCountry);
            setPhone(group.phone.substring(matchedCountry.dialCode.length));
          } else {
            setPhone(group.phone);
          }
        }
      }
      setLoading(false);
    } catch (error) {
      Alert.alert('خطأ', 'فشل في تحميل بيانات المجموعة');
      router.back();
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال اسم المجموعة');
      return;
    }

    // التحقق من صحة رقم الهاتف
    if (phone.trim()) {
      const validation = validatePhoneNumber(phone.trim(), selectedCountry.dialCode);
      if (!validation.isValid) {
        Alert.alert('خطأ في رقم الهاتف', validation.error || 'رقم الهاتف غير صحيح');
        return;
      }
    }

    try {
      let fullPhone = null;
      if (phone.trim()) {
        const validation = validatePhoneNumber(phone.trim(), selectedCountry.dialCode);
        fullPhone = `${selectedCountry.dialCode}${validation.formattedNumber}`;
      }
        
      await updateGroup(groupId, name.trim(), fullPhone);

      Alert.alert('نجح', 'تم تحديث بيانات المجموعة بنجاح', [
        {
          text: 'موافق',
          onPress: () => router.back()
        }
      ]);
    } catch (error) {
      Alert.alert('خطأ', 'فشل في تحديث بيانات المجموعة');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>جاري التحميل...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>تعديل بيانات المجموعة</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>اسم المجموعة *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="أدخل اسم المجموعة"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>رقم هاتف المجموعة (اختياري)</Text>
          <Text style={styles.hint}>
            رقم الهاتف سيُستخدم لإرسال التقرير الجماعي للمجموعة
          </Text>
          
          <View style={styles.phoneContainer}>
            <TextInput
              style={styles.phoneInput}
              value={phone}
              onChangeText={setPhone}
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

        <View style={styles.buttonsContainer}>
          <TouchableOpacity style={styles.saveButton} onPress={handleSubmit}>
            <Text style={styles.saveButtonText}>حفظ التعديلات</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
            <Text style={styles.cancelButtonText}>إلغاء</Text>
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
    paddingBottom: 24,
    flexDirection: 'row-reverse',
    alignItems: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
    fontSize: 19,
    color: '#64748b',
  },
  inputContainer: {
    marginBottom: 24,
  },
  label: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 10,
    textAlign: 'right',
  },
  hint: {
    fontSize: 16,
    color: '#64748b',
    marginBottom: 10,
    textAlign: 'right',
    lineHeight: 22,
  },
  input: {
    backgroundColor: '#ffffff',
    padding: 18,
    borderRadius: 12,
    fontSize: 19,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    textAlign: 'right',
  },
  phoneContainer: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  phoneInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 18,
    borderRadius: 12,
    fontSize: 19,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    textAlign: 'right',
  },
  countryButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 6,
    minWidth: 110,
  },
  countryFlag: {
    fontSize: 28,
  },
  countryCode: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  buttonsContainer: {
    marginTop: 24,
  },
  saveButton: {
    backgroundColor: '#6366f1',
    paddingVertical: 18,
    borderRadius: 12,
    marginBottom: 12,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cancelButton: {
    backgroundColor: '#e2e8f0',
    paddingVertical: 18,
    borderRadius: 12,
  },
  cancelButtonText: {
    color: '#475569',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
