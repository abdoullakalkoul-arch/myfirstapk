import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet, I18nManager } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { getStudentById, updateStudent } from '@/src/database/students';
import { getAllGroups } from '@/src/database/groups';
import { Group } from '@/src/types';
import { formatNumber } from '@/src/utils/numberConverter';
import CountryPickerModal, { Country, COUNTRIES } from '@/src/components/CountryPickerModal';
import { validatePhoneNumber } from '@/src/utils/phoneValidation';


export default function EditStudentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const studentId = parseInt(params.id as string);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [price, setPrice] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [studentType, setStudentType] = useState<'individual' | 'group'>('individual');
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const student = await getStudentById(studentId);
      if (student) {
        setName(student.name);
        setGrade(student.grade);
        setPrice(student.price.toString());
        
        if (student.phone) {
          const matchedCountry = COUNTRIES.find(c => student.phone?.startsWith(c.dialCode));
          if (matchedCountry) {
            setSelectedCountry(matchedCountry);
            setPhone(student.phone.substring(matchedCountry.dialCode.length));
          } else {
            setPhone(student.phone);
          }
        }
        
        if (student.groupId) {
          setStudentType('group');
          setSelectedGroupId(student.groupId);
        }
      }
      
      const groupsData = await getAllGroups();
      setGroups(groupsData);
      setLoading(false);
    } catch (error) {
      Alert.alert('خطأ', 'فشل في تحميل بيانات الطالب');
      router.back();
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال اسم الطالب/ـة');
      return;
    }
    if (!grade.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال الصف');
      return;
    }
    if (!price.trim() || isNaN(Number(price)) || Number(price) <= 0) {
      Alert.alert('خطأ', 'الرجاء إدخال سعر صحيح');
      return;
    }

    if (studentType === 'group' && !selectedGroupId) {
      Alert.alert('خطأ', 'الرجاء اختيار مجموعة');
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
        
      await updateStudent(
        studentId,
        name.trim(),
        grade.trim(),
        Number(price),
        fullPhone,
        studentType === 'group' ? selectedGroupId : null
      );

      Alert.alert('نجح', 'تم تحديث بيانات الطالب/ـة بنجاح', [
        {
          text: 'موافق',
          onPress: () => router.back()
        }
      ]);
    } catch (error) {
      Alert.alert('خطأ', 'فشل في تحديث بيانات الطالب/ـة');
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
        <Text style={styles.headerTitle}>تعديل بيانات الطالب/ـة</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>اسم الطالب/ـة *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="أدخل اسم الطالب/ـة"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>الصف *</Text>
          <TextInput
            style={styles.input}
            value={grade}
            onChangeText={setGrade}
            placeholder="مثال: التاسع"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>سعر الحصة (ل.س) *</Text>
          <TextInput
            style={styles.input}
            value={price}
            onChangeText={setPrice}
            placeholder="مثال: 50000"
            keyboardType="numeric"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>رقم الهاتف (اختياري)</Text>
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

        <View style={styles.inputContainer}>
          <Text style={styles.label}>نوع الطالب/ـة *</Text>
          <View style={styles.typeButtons}>
            <TouchableOpacity
              style={[styles.typeButton, studentType === 'individual' && styles.typeButtonActive]}
              onPress={() => {
                setStudentType('individual');
                setSelectedGroupId(null);
              }}
            >
              <Text style={[styles.typeButtonText, studentType === 'individual' && styles.typeButtonTextActive]}>
                فردي
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeButton, studentType === 'group' && styles.typeButtonActive]}
              onPress={() => setStudentType('group')}
            >
              <Text style={[styles.typeButtonText, studentType === 'group' && styles.typeButtonTextActive]}>
                مجموعة
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {studentType === 'group' && (
          <View style={styles.inputContainer}>
            <Text style={styles.label}>اختر المجموعة</Text>
            {groups.map((group) => (
              <TouchableOpacity
                key={group.id}
                style={[styles.groupItem, selectedGroupId === group.id && styles.groupItemSelected]}
                onPress={() => setSelectedGroupId(group.id)}
              >
                <Text style={[styles.groupItemText, selectedGroupId === group.id && styles.groupItemTextSelected]}>
                  {group.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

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
    marginBottom: 20,
  },
  label: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 10,
    textAlign: 'right',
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
  typeButtons: {
    flexDirection: 'row-reverse',
  },
  typeButton: {
    flex: 1,
    paddingVertical: 16,
    marginHorizontal: 6,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
  },
  typeButtonActive: {
    backgroundColor: '#6366f1',
  },
  typeButtonText: {
    textAlign: 'center',
    fontSize: 19,
    fontWeight: 'bold',
    color: '#475569',
  },
  typeButtonTextActive: {
    color: '#ffffff',
  },
  groupItem: {
    padding: 16,
    marginBottom: 10,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  groupItemSelected: {
    backgroundColor: '#dbeafe',
    borderColor: '#6366f1',
  },
  groupItemText: {
    fontSize: 19,
    textAlign: 'right',
    color: '#475569',
  },
  groupItemTextSelected: {
    color: '#6366f1',
    fontWeight: 'bold',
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
