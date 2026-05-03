/** API / mock farklı yazımları ve tr-TR büyük-küçük harf kurallarını tek kategoride toplar. */
export function canonicalEventType(type) {
  if (type == null || type === '') return '';
  const t = String(type).replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr-TR');
  if (t === 'relocation' || t === 'taşıma' || t === 'tasma') return 'taşıma';
  if (t === 'closure' || t === 'kapanış' || t === 'kapanis') return 'kapanış';
  if (t === 'expansion' || t === 'genişleme' || t === 'genisleme') return 'genişleme';
  if (t === 'new_plant' || t === 'new plant' || t === 'yeni tesis') return 'yeni tesis';
  if (t === 'tender' || t === 'ihale') return 'ihale';
  return t;
}

/** Zaman çizelgesi şerit sınıfları (evt-relocation, …) */
export function canonicalToLaneId(type) {
  const c = canonicalEventType(type);
  if (c === 'taşıma') return 'relocation';
  if (c === 'kapanış') return 'closure';
  if (c === 'genişleme') return 'expansion';
  if (c === 'yeni tesis') return 'new_plant';
  if (c === 'ihale') return 'tender';
  return 'relocation';
}
