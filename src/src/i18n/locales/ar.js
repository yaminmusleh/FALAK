import content from './ar.planets.js';
import surface from './ar.surface.js';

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
    backToPlanet: surface.backToPlanet,
    surface: surface.ui,
    back: 'النظام الشمسي',
    soundOn: 'الصوت مفعّل. اضغط لإيقافه',
    soundOff: 'الصوت متوقف. اضغط لتشغيله',
    panel: {
      about: 'نبذة عن الكوكب',
      didYouKnow: 'هل تعلم؟',
      data: 'بيانات الكوكب',
      facts: 'حقائق ممتعة',
      learn: 'افهم الكوكب',
      moonsNote: 'يزداد العدد كلما أكّد الفلكيون اكتشاف أقمار صغيرة جديدة.',
    },
    stats: {
      distance: 'المسافة عن الشمس',
      diameter: 'القطر',
      day: 'مدة اليوم',
      year: 'مدة السنة',
      temperature: 'متوسط درجة الحرارة',
      moons: 'عدد الأقمار المعروفة',
      gravity: 'الجاذبية',
      atmosphere: 'الغلاف الجوي',
    },
  },
  units: {
    millionKm: '{n} مليون كم',
    km: '{n} كم',
    au: '{n} وحدة فلكية',
    hours: '{n} ساعة',
    days: '{n} يوم أرضي',
    years: '{n} سنة أرضية',
    celsius: '{n} درجة مئوية',
    gravity: '{n} م/ث² ({g} ضعف جاذبية الأرض)',
    noMoons: 'لا يوجد',
    retro: 'يدور بالاتجاه المعاكس',
  },
  classification: {
    terrestrial: 'كوكب صخري',
    gas: 'عملاق غازي',
    ice: 'عملاق جليدي',
  },
  continents: surface.continents,
  planets: Object.fromEntries(
    Object.entries({
      mercury: 'عطارد', venus: 'الزهرة', earth: 'الأرض', mars: 'المريخ',
      jupiter: 'المشتري', saturn: 'زحل', uranus: 'أورانوس', neptune: 'نبتون',
    }).map(([id, name]) => [id, { name, ...content[id], ...surface.planets[id] }]),
  ),
};
