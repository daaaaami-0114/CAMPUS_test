// TXT is the source of truth. No geocoding guesses or CSV conversion.
(function (root) {
  function resolveLocation(raw) {
    const value = (raw || '').trim();
    if (!value || value === '없음') return { reason: '위치 정보 없음' };
    const pair = value.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
    if (pair) {
      const lat = Number(pair[1]), lng = Number(pair[2]);
      return Math.abs(lat) <= 90 && Math.abs(lng) <= 180
        ? { lat, lng, method: '원본 좌표' } : { reason: '좌표 범위 오류' };
    }
    let code = value.split(/\s+/)[0].toUpperCase();
    if (code.startsWith('8Q987RWP+XX')) return { reason: '원본 예시 Plus Code 제외' };
    if (/^[23456789CFGHJMPQRVWX]{4}\+[23456789CFGHJMPQRVWX]{2,3}$/.test(code)) {
      // Existing map/map.js supplies 8Q98 for ERICA/Ansan only.
      if (value !== code && !value.includes('안산시')) return { reason: '짧은 Plus Code의 지역 기준 확인 필요' };
      code = '8Q98' + code;
    }
    if (!/^[23456789CFGHJMPQRVWX]{8}\+[23456789CFGHJMPQRVWX]{2,3}$/.test(code)) {
      return { reason: '지원하지 않거나 잘못된 위치 형식' };
    }
    const position = decodePlusCode(code);
    if (!position || Math.abs(position.lat) > 90 || Math.abs(position.lng) > 180) return { reason: 'Plus Code 범위 오류' };
    return { ...position, code, method: '원본 Plus Code 변환' };
  }

  function parseTxt(text, source) {
    const records = [], ignored = [];
    let current = null, sectionCategory = '';
    text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      if ((/^-\s*/.test(trimmed) || /^\s+\d+[.)]\s/.test(line)) && current && !/\s-\s/.test(trimmed)) {
        const tail = trimmed.match(/\s*\[([^\]]*)\]\s*$/);
        current.benefit += '\n' + (tail ? trimmed.slice(0, tail.index) : trimmed);
        if (tail) {
          current.locationText = tail[1];
          delete current.reason;
          Object.assign(current, resolveLocation(tail[1]));
          current.id = current.name.replace(/\s+/g, '') + '@' + current.lat + ',' + current.lng;
        }
        return;
      }
      if (/^(식당|카페|주류|기타)$/.test(trimmed)) sectionCategory = trimmed;
      const match = trimmed.match(/^(?:\d+(?:-\d+)?[.)]\s*)?(.+?)\s+-\s*(.+)$/);
      if (!match) { ignored.push({ line: index + 1, text: line }); return; }
      let name = match[1].trim(), benefit = match[2].trim(), category = sectionCategory;
      const categoryMatch = name.match(/\((식당|카페|술집|생활|기타|여가|뷰티|스포츠|의료|교육|복지)\)\s*$/);
      if (categoryMatch) { category = categoryMatch[1]; name = name.slice(0, categoryMatch.index).trim(); }
      const locationMatch = benefit.match(/\s*\[([^\]]*)\]\s*$/) || benefit.match(/\s+([23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}(?:\s+[^\d]+)?|\d{2}\.\d+\s*,\s*\d{3}\.\d+)\s*$/i);
      const locationText = locationMatch ? locationMatch[1] : '';
      if (locationMatch) benefit = benefit.slice(0, locationMatch.index).trim();
      const location = resolveLocation(locationText);
      current = {
        id: name.replace(/\s+/g, '') + '@' + (location.lat === undefined ? source.file + ':' + (index + 1) : location.lat + ',' + location.lng),
        name, category, benefit, condition: '', period: '',
        orgType: source.orgType, orgName: source.orgName,
        sourceFile: source.file, sourceLine: index + 1, locationText, ...location
      };
      records.push(current);
    });
    return { records, ignored };
  }

  async function loadAll(base = './data/') {
    const response = await fetch(base + 'sources.json');
    if (!response.ok) throw new Error('TXT 목록을 불러오지 못했습니다.');
    const sources = await response.json();
    const results = await Promise.all(sources.map(async source => {
      const res = await fetch(base + 'original/' + encodeURIComponent(source.file));
      if (!res.ok) throw new Error(source.file + ': HTTP ' + res.status);
      return parseTxt(await res.text(), source);
    }));
    return { records: results.flatMap(r => r.records), ignored: results.flatMap(r => r.ignored) };
  }
  root.CampusData = { resolveLocation, parseTxt, loadAll };
  if (typeof module !== 'undefined') module.exports = root.CampusData;
})(typeof globalThis === 'undefined' ? window : globalThis);
