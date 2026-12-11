// Úvodní animace na hlavní stránce: jednou za návštěvu, ne při omezeném pohybu.
// Běží v <head>, aby se obsah neprobliknul před ní.
try {
  if (!sessionStorage.getItem('phIntro') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sessionStorage.setItem('phIntro', '1');
    document.documentElement.classList.add('ph-intro-on');
  }
} catch { /* bez úložiště se animace prostě neukáže */ }
