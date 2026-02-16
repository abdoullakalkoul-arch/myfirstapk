import { Country } from '../types';

export const COUNTRIES: Country[] = [
  {
    code: 'SY',
    name: 'سوريا',
    dialCode: '+963',
    flag: '🖤S🔴Y🔴R🔴I🟢A' // SYRIA: S أسود، YRI أحمر، A أخضر
  },
  {
    code: 'KW',
    name: 'الكويت',
    dialCode: '+965',
    flag: '🇰🇼'
  },
  {
    code: 'SA',
    name: 'السعودية',
    dialCode: '+966',
    flag: '🇸🇦'
  },
  {
    code: 'QA',
    name: 'قطر',
    dialCode: '+974',
    flag: '🇶🇦'
  },
  {
    code: 'BH',
    name: 'البحرين',
    dialCode: '+973',
    flag: '🇧🇭'
  },
  {
    code: 'AE',
    name: 'الإمارات',
    dialCode: '+971',
    flag: '🇦🇪'
  },
  {
    code: 'OM',
    name: 'عمان',
    dialCode: '+968',
    flag: '🇴🇲'
  }
];

export const DEFAULT_COUNTRY = COUNTRIES[0]; // سوريا
