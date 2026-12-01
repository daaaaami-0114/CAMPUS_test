// Decoder retained from feature/map/map/map.js; callers validate and resolve first.
// Plus Code(Open Location Code)를 { lat, lng } 좌표로 변환하는 함수
function decodePlusCode(plusCode) {
  const ALPHABET = "23456789CFGHJMPQRVWX";
  const SEPARATOR = "+";

  if (!plusCode || typeof plusCode !== "string") return null;

  let clean = plusCode.trim().toUpperCase();
  if (clean.includes(" ")) {
    clean = clean.split(" ")[0];
  }

  const sepIdx = clean.indexOf(SEPARATOR);
  if (sepIdx === -1) return null;

  const digits = clean.replace(SEPARATOR, "");
  if (digits.length < 8) {
    console.warn("짧은 Plus Code는 기준 지역 정보가 필요합니다:", plusCode);
    return null;
  }

  let latVal = -90.0;
  let lngVal = -180.0;
  let latRes = 20.0;
  let lngRes = 20.0;

  const pairPart = digits.slice(0, Math.min(digits.length, 10));
  for (let i = 0; i < pairPart.length - 1; i += 2) {
    const latDigit = ALPHABET.indexOf(pairPart[i]);
    const lngDigit = ALPHABET.indexOf(pairPart[i + 1]);
    if (latDigit === -1 || lngDigit === -1) return null;

    latVal += latDigit * latRes;
    lngVal += lngDigit * lngRes;

    if (i < 8) {
      latRes /= 20.0;
      lngRes /= 20.0;
    }
  }

  if (digits.length > 10) {
    const extraPart = digits.slice(10);
    for (let i = 0; i < extraPart.length; i++) {
      const idx = ALPHABET.indexOf(extraPart[i]);
      if (idx === -1) return null;

      const row = Math.floor(idx / 4);
      const col = idx % 4;
      latRes /= 5.0;
      lngRes /= 4.0;
      latVal += row * latRes;
      lngVal += col * lngRes;
    }
  }

  return {
    lat: latVal + latRes / 2.0,
    lng: lngVal + lngRes / 2.0,
  };
}


if (typeof module !== "undefined") module.exports = { decodePlusCode };
