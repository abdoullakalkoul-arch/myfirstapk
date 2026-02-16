const ones = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
const tens = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const teens = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const hundreds = ['', 'مئة', 'مئتان', 'ثلاثمئة', 'أربعمئة', 'خمسمئة', 'ستمئة', 'سبعمئة', 'ثمانمئة', 'تسعمئة'];

function convertHundreds(num: number): string {
  if (num === 0) return '';
  
  let result = '';
  const h = Math.floor(num / 100);
  const t = Math.floor((num % 100) / 10);
  const o = num % 10;
  
  if (h > 0) {
    result += hundreds[h];
  }
  
  if (t === 1) {
    if (result) result += ' و ';
    result += teens[o];
  } else {
    if (t > 0) {
      if (result) result += ' و ';
      result += tens[t];
    }
    if (o > 0) {
      if (result) result += ' و ';
      result += ones[o];
    }
  }
  
  return result;
}

export function numberToArabicWords(num: number): string {
  if (num === 0) return 'صفر';
  
  const billions = Math.floor(num / 1000000000);
  const millions = Math.floor((num % 1000000000) / 1000000);
  const thousands = Math.floor((num % 1000000) / 1000);
  const remainder = num % 1000;
  
  let result = '';
  
  if (billions > 0) {
    result += convertHundreds(billions);
    if (billions === 1) {
      result += ' مليار';
    } else if (billions === 2) {
      result = 'ملياران';
    } else {
      result += ' مليار';
    }
  }
  
  if (millions > 0) {
    if (result) result += ' و ';
    result += convertHundreds(millions);
    if (millions === 1) {
      result += ' مليون';
    } else if (millions === 2) {
      result = result.replace(convertHundreds(millions), 'مليونان');
    } else {
      result += ' مليون';
    }
  }
  
  if (thousands > 0) {
    if (result) result += ' و ';
    result += convertHundreds(thousands);
    if (thousands === 1) {
      result += ' ألف';
    } else if (thousands === 2) {
      result = result.replace(convertHundreds(thousands), 'ألفان');
    } else {
      result += ' ألف';
    }
  }
  
  if (remainder > 0) {
    if (result) result += ' و ';
    result += convertHundreds(remainder);
  }
  
  return result;
}

export function toEnglishNumbers(str: string | number): string {
  const num = typeof str === 'number' ? str.toString() : str;
  return num.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString());
}

export function formatCurrency(amount: number): string {
  const formatted = amount.toLocaleString('en-US');
  return toEnglishNumbers(formatted) + ' ل.س';
}

export function formatDate(date: string): string {
  const d = new Date(date);
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const dayName = days[d.getDay()];
  const day = d.getDate();
  const month = d.getMonth() + 1;
  const year = d.getFullYear();
  
  return `${dayName} ${toEnglishNumbers(day)}/${toEnglishNumbers(month)}/${toEnglishNumbers(year)}`;
}

export function formatNumber(num: number): string {
  return toEnglishNumbers(num.toString());
}
