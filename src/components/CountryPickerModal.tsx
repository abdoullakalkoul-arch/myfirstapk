import React from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet, I18nManager, Image } from 'react-native';

// RTL is handled in root layout

export interface Country {
  code: string;
  name: string;
  nameAr: string;
  dialCode: string;
  flag: string;
  flagImage?: any;
}

export const COUNTRIES: Country[] = [
  { code: 'SY', name: 'Syria', nameAr: 'سوريا', dialCode: '+963', flag: '🟩⬜🟥', flagImage: require('@/assets/flags/syria-new.png') },
  { code: 'KW', name: 'Kuwait', nameAr: 'الكويت', dialCode: '+965', flag: '🇰🇼' },
  { code: 'SA', name: 'Saudi Arabia', nameAr: 'السعودية', dialCode: '+966', flag: '🇸🇦' },
  { code: 'QA', name: 'Qatar', nameAr: 'قطر', dialCode: '+974', flag: '🇶🇦' },
  { code: 'BH', name: 'Bahrain', nameAr: 'البحرين', dialCode: '+973', flag: '🇧🇭' },
  { code: 'AE', name: 'UAE', nameAr: 'الإمارات', dialCode: '+971', flag: '🇦🇪' },
  { code: 'OM', name: 'Oman', nameAr: 'سلطنة عمان', dialCode: '+968', flag: '🇴🇲' },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (country: Country) => void;
  selectedCountry?: Country;
}

export default function CountryPickerModal({ visible, onClose, onSelect, selectedCountry }: Props) {
  const renderCountry = ({ item }: { item: Country }) => (
    <TouchableOpacity
      style={[
        styles.countryItem,
        selectedCountry?.code === item.code && styles.countryItemSelected
      ]}
      onPress={() => {
        onSelect(item);
        onClose();
      }}
      activeOpacity={0.7}
    >
      {item.flagImage ? (
        <Image source={item.flagImage} style={styles.countryFlagImage} />
      ) : (
        <Text style={styles.countryFlag}>{item.flag}</Text>
      )}
      <View style={styles.countryInfo}>
        <Text style={styles.countryName}>{item.nameAr}</Text>
        <Text style={styles.countryDialCode}>{item.dialCode}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>اختر الدولة</Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>✖️</Text>
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={COUNTRIES}
            renderItem={renderCountry}
            keyExtractor={(item) => item.code}
            contentContainerStyle={styles.listContent}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
  },
  header: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 20,
  },
  listContent: {
    padding: 16,
  },
  countryItem: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 18,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  countryItemSelected: {
    backgroundColor: '#dbeafe',
    borderColor: '#6366f1',
  },
  countryFlag: {
    fontSize: 32,
    marginLeft: 16,
  },
  countryFlagImage: {
    width: 48,
    height: 32,
    marginLeft: 16,
    borderRadius: 4,
  },
  countryInfo: {
    flex: 1,
    alignItems: 'flex-end',
  },
  countryName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
  },
  countryDialCode: {
    fontSize: 16,
    color: '#64748b',
  },
});
