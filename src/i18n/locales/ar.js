export default {
  meta: { code: 'ar', dir: 'rtl', short: 'AR', nativeName: 'العربية' },
  ui: {
    title: 'النظام الشمسي',
    subtitle: 'رحلة تفاعلية عبر جوارنا الكوني.',
    instruction: 'اختر كوكبًا لتستكشفه.',
    instructionTouch: 'المس كوكبًا لتستكشفه.',
    loading: 'جارٍ تجهيز النظام الشمسي',
    loadingDetail: 'جارٍ رسم أسطح الكواكب',
    language: 'اللغة',
    noWebgl: 'متصفحك أو جهازك لا يدعم WebGL، وهو مطلوب لتشغيل هذه التجربة.',
  },
  classification: {
    terrestrial: 'كوكب صخري',
    gas: 'عملاق غازي',
    ice: 'عملاق جليدي',
  },
  planets: {
    mercury: { name: 'عطارد' },
    venus: { name: 'الزهرة' },
    earth: { name: 'الأرض' },
    mars: { name: 'المريخ' },
    jupiter: { name: 'المشتري' },
    saturn: { name: 'زحل' },
    uranus: { name: 'أورانوس' },
    neptune: { name: 'نبتون' },
  },
};
