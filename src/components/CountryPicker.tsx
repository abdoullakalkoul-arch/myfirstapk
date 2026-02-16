import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet, FlatList, I18nManager, Image } from 'react-native';

// RTL is handled in root layout

export interface Country {
  code: string;
  name: string;
  flag: string;
  dialCode: string;
  flagImage?: any;
}

const COUNTRIES: Country[] = [
  { code: 'SY', name: 'سوريا', flag: '🇸🇾', dialCode: '+963', flagImage: require('@/assets/flags/syria-new.png') },
  { code: 'KW', name: 'الكويت', flag: '🇰🇼', dialCode: '+965' },
  { code: 'SA', name: 'السعودية', flag: '🇸🇦', dialCode: '+966' },
  { code: 'QA', name: 'قطر', flag: '🇶🇦', dialCode: '+974' },
  { code: 'BH', name: 'البحرين', flag: '🇧🇭', dialCode: '+973' },
  { code: 'AE', name: 'الإمارات', flag: '🇦🇪', dialCode: '+971' },
  { code: 'OM', name: 'عمان', flag: '🇴🇲', dialCode: '+968' },
];

interface Props {
  selectedCountry: Country;
  onSelectCountry: (country: Country) => void;
}

export default function CountryPicker({ selectedCountry, onSelectCountry }: Props) {
  const [modalVisible, setModalVisible] = useState(false);

  const handleSelect = (country: Country) => {
    onSelectCountry(country);
    setModalVisible(false);
  };

  return (
    <View>
      <TouchableOpacity
        style={styles.pickerButton}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
      >
        {selectedCountry.flagImage ? (
          <Image source={selectedCountry.flagImage} style={styles.flagImage} />
        ) : (
          <Text style={styles.flagText}>{selectedCountry.flag}</Text>
        )}
        <Text style={styles.dialCodeText}>{selectedCountry.dialCode}</Text>
        <Text style={styles.arrowText}>▼</Text>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>اختر الدولة</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.closeButton}>✖️</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={COUNTRIES}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.countryItem,
                    selectedCountry.code === item.code && styles.countryItemSelected
                  ]}
                  onPress={() => handleSelect(item)}
                  activeOpacity={0.7}
                >
                  {item.flagImage ? (
                    <Image source={item.flagImage} style={styles.countryFlagImage} />
                  ) : (
                    <Text style={styles.countryFlag}>{item.flag}</Text>
                  )}
                  <Text style={styles.countryName}>{item.name}</Text>
                  <Text style={styles.countryDialCode}>{item.dialCode}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

export { COUNTRIES };

const styles = StyleSheet.create({
  pickerButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  flagText: {
    fontSize: 28,
  },
  flagImage: {
    width: 36,
    height: 24,
    borderRadius: 3,
  },
  dialCodeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
  },
  arrowText: {
    fontSize: 14,
    color: '#64748b',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    width: '85%',
    maxHeight: '70%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#6366f1',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  closeButton: {
    fontSize: 24,
    color: '#ffffff',
  },
  countryItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  countryItemSelected: {
    backgroundColor: '#dbeafe',
  },
  countryFlag: {
    fontSize: 32,
  },
  countryFlagImage: {
    width: 48,
    height: 32,
    borderRadius: 4,
  },
  countryName: {
    fontSize: 19,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
    textAlign: 'right',
  },
  countryDialCode: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#6366f1',
  },
});
