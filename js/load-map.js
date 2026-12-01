(function () {
  const status = document.getElementById('status');
  window.gm_authFailure = function () {
    status.textContent = 'Google Maps 인증에 실패했습니다. API 키의 허용 웹사이트, Maps JavaScript API 활성화 및 결제 설정을 확인하세요.';
  };
  const key = window.CAMPUS_CONFIG?.googleMapsApiKey;
  if (!key) { status.textContent = 'Google Maps API 키 설정이 필요합니다.'; return; }
  const script = document.createElement('script');
  script.async = true;
  const params = new URLSearchParams({key,loading:'async',callback:'initMap',v:'weekly',libraries:'marker',language:'ko'});
  script.src = 'https://maps.googleapis.com/maps/api/js?' + params;
  script.onerror = () => { status.textContent = 'Google Maps를 내려받지 못했습니다. 네트워크 연결을 확인하세요.'; };
  document.head.appendChild(script);
})();
