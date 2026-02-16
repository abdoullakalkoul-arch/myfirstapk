import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, StyleSheet, I18nManager } from 'react-native';
import { useRouter } from 'expo-router';
import { createStudent } from '@/src/database/students';
import { getAllGroups, createGroup } from '@/src/database/groups';
import { Group } from '@/src/types';
import PhoneInput from '@/src/components/PhoneInput';
import CountryPickerModal, { Country, COUNTRIES } from '@/src/components/CountryPickerModal';
import { validatePhoneNumber } from '@/src/utils/phoneValidation';


export default function AddStudentScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [grade, setGrade] = useState('');
  const [price, setPrice] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(COUNTRIES[0]);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [studentType, setStudentType] = useState<'individual' | 'group'>('individual');
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [groups, setGroups] = useState<Group[]>([]);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupPhone, setNewGroupPhone] = useState('');
  const [newGroupCountry, setNewGroupCountry] = useState<Country>(COUNTRIES[0]);
  const [showGroupCountryPicker, setShowGroupCountryPicker] = useState(false);
  const [showNewGroupForm, setShowNewGroupForm] = useState(false);

  useEffect(() => {
    loadGroups();
  }, []);

  const loadGroups = async () => {
    const data = await getAllGroups();
    setGroups(data);
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال اسم المجموعة');
      return;
    }

    // التحقق من صحة رقم الهاتف
    if (newGroupPhone.trim()) {
      const validation = validatePhoneNumber(newGroupPhone.trim(), newGroupCountry.dialCode);
      if (!validation.isValid) {
        Alert.alert('خطأ في رقم الهاتف', validation.error || 'رقم الهاتف غير صحيح');
        return;
      }
    }

    try {
      let fullGroupPhone = null;
      if (newGroupPhone.trim()) {
        const validation = validatePhoneNumber(newGroupPhone.trim(), newGroupCountry.dialCode);
        fullGroupPhone = `${newGroupCountry.dialCode}${validation.formattedNumber}`;
      }
        
      const groupId = await createGroup(
        newGroupName.trim(), 
        fullGroupPhone
      );
      
      setNewGroupName('');
      setNewGroupPhone('');
      setShowNewGroupForm(false);
      await loadGroups();
      setSelectedGroupId(groupId);
      Alert.alert('نجح', 'تم إنشاء المجموعة بنجاح');
    } catch (error: any) {
      console.error('Error creating group:', error);
      Alert.alert('خطأ', 'فشل في إنشاء المجموعة: ' + (error.message || 'خطأ غير معروف'));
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
      Alert.alert('خطأ', 'الرجاء اختيار مجموعة أو إنشاء مجموعة جديدة');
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

      await createStudent(
        name.trim(),
        grade.trim(),
        Number(price),
        fullPhone,
        studentType === 'group' ? selectedGroupId : null
      );

      Alert.alert('نجح', 'تم إضافة الطالب/ـة بنجاح', [
        {
          text: 'موافق',
          onPress: () => router.back()
        }
      ]);
    } catch (error) {
      Alert.alert('خطأ', 'فشل في إضافة الطالب/ـة');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>➕ إضافة طالب/ـة جديد/ة</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.inputContainer}>
          <Text style={styles.label}>👤 اسم الطالب/ـة *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="أدخل اسم الطالب/ـة"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>📚 الصف *</Text>
          <TextInput
            style={styles.input}
            value={grade}
            onChangeText={setGrade}
            placeholder="مثال: التاسع"
            placeholderTextColor="#94a3b8"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>💰 سعر الحصة (ل.س) *</Text>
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
          <Text style={styles.label}>📱 رقم الهاتف (اختياري)</Text>
          <Text style={styles.hint}>يمكنك ترك هذا الحقل فارغاً</Text>
          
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
          <Text style={styles.label}>📋 نوع الطالب/ـة *</Text>
          <View style={styles.typeButtons}>
            <TouchableOpacity
              style={[styles.typeButton, studentType === 'individual' && styles.typeButtonActive]}
              onPress={() => {
                setStudentType('individual');
                setSelectedGroupId(null);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.typeButtonText, studentType === 'individual' && styles.typeButtonTextActive]}>
                👤 فردي
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeButton, studentType === 'group' && styles.typeButtonActive]}
              onPress={() => setStudentType('group')}
              activeOpacity={0.7}
            >
              <Text style={[styles.typeButtonText, studentType === 'group' && styles.typeButtonTextActive]}>
                👥 مجموعة
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {studentType === 'group' && (
          <>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>👥 اختر المجموعة</Text>
              {groups.length > 0 ? (
                groups.map((group) => (
                  <TouchableOpacity
                    key={group.id}
                    style={[styles.groupItem, selectedGroupId === group.id && styles.groupItemSelected]}
                    onPress={() => setSelectedGroupId(group.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.groupItemText, selectedGroupId === group.id && styles.groupItemTextSelected]}>
                      {group.name}
                    </Text>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.noGroupsText}>لا توجد مجموعات. أنشئ مجموعة جديدة أدناه.</Text>
              )}
            </View>

            <TouchableOpacity
              style={styles.createGroupButton}
              onPress={() => setShowNewGroupForm(!showNewGroupForm)}
              activeOpacity={0.7}
            >
              <Text style={styles.createGroupButtonText}>
                {showNewGroupForm ? '✖️ إلغاء' : '➕ إنشاء مجموعة جديدة'}
              </Text>
            </TouchableOpacity>

            {showNewGroupForm && (
              <View style={styles.newGroupForm}>
                <View style={styles.inputContainer}>
                  <Text style={styles.label}>اسم المجموعة الجديدة</Text>
                  <TextInput
                    style={styles.input}
                    value={newGroupName}
                    onChangeText={setNewGroupName}
                    placeholder="مثال: مجموعة التاسع مساءً"
                    placeholderTextColor="#94a3b8"
                  />
                </View>

                <View style={styles.inputContainer}>
                  <Text style={styles.label}>رقم هاتف المجموعة (اختياري)</Text>
                  <Text style={styles.hint}>لإرسال التقارير الجماعية</Text>
                  
                  <View style={styles.phoneContainer}>
                    <TextInput
                      style={styles.phoneInput}
                      value={newGroupPhone}
                      onChangeText={setNewGroupPhone}
                      placeholder="933445566"
                      keyboardType="phone-pad"
                      placeholderTextColor="#94a3b8"
                    />
                    <TouchableOpacity
                      style={styles.countryButton}
                      onPress={() => setShowGroupCountryPicker(true)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.countryFlag}>{newGroupCountry.flag}</Text>
                      <Text style={styles.countryCode}>{newGroupCountry.dialCode}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.confirmGroupButton}
                  onPress={handleCreateGroup}
                  activeOpacity={0.7}
                >
                  <Text style={styles.confirmGroupButtonText}>✔️ إنشاء المجموعة</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        )}

        <View style={styles.buttonsContainer}>
          <TouchableOpacity style={styles.saveButton} onPress={handleSubmit} activeOpacity={0.7}>
            <Text style={styles.saveButtonText}>💾 حفظ الطالب/ـة</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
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

      <CountryPickerModal
        visible={showGroupCountryPicker}
        onClose={() => setShowGroupCountryPicker(false)}
        onSelect={setNewGroupCountry}
        selectedCountry={newGroupCountry}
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
    marginBottom: 8,
    textAlign: 'right',
    fontStyle: 'italic',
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
    gap: 12,
  },
  phoneInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 14,
    fontSize: 20,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    textAlign: 'right',
    minHeight: 60,
  },
  countryButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 8,
    minWidth: 120,
  },
  countryFlag: {
    fontSize: 28,
  },
  countryCode: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  typeButtons: {
    flexDirection: 'row-reverse',
    gap: 12,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    elevation: 2,
  },
  typeButtonActive: {
    backgroundColor: '#6366f1',
    elevation: 4,
  },
  typeButtonText: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
    color: '#475569',
  },
  typeButtonTextActive: {
    color: '#ffffff',
  },
  groupItem: {
    padding: 18,
    marginBottom: 12,
    borderRadius: 14,
    backgroundColor: '#f1f5f9',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  groupItemSelected: {
    backgroundColor: '#dbeafe',
    borderColor: '#6366f1',
  },
  groupItemText: {
    fontSize: 20,
    textAlign: 'right',
    color: '#475569',
    fontWeight: '600',
  },
  groupItemTextSelected: {
    color: '#6366f1',
    fontWeight: 'bold',
  },
  noGroupsText: {
    fontSize: 18,
    color: '#64748b',
    textAlign: 'center',
    padding: 20,
    fontStyle: 'italic',
  },
  createGroupButton: {
    backgroundColor: '#10b981',
    paddingVertical: 16,
    borderRadius: 14,
    marginBottom: 16,
    elevation: 3,
  },
  createGroupButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  newGroupForm: {
    backgroundColor: '#f8fafc',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#e2e8f0',
  },
  confirmGroupButton: {
    backgroundColor: '#059669',
    paddingVertical: 16,
    borderRadius: 12,
    elevation: 2,
  },
  confirmGroupButtonText: {
    color: '#ffffff',
    fontSize: 19,
    fontWeight: 'bold',
    textAlign: 'center',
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
