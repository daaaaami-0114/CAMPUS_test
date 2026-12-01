
    // -------------------------------------------------------
    // 1. 제휴 가게 데이터 및 지도 상태
    // -------------------------------------------------------

    let partners = [];
    let allPartners = [];
    let initializationStarted = false;
    let map;
    let currentMarkers = [];
    let currentInfoWindow = null;

    let AdvancedMarkerElement;
    let PinElement;

    // 단체 유형별 색상
    const orgColors = {
      "총학생회": "#e63946",
      "단과대": "#2a9d8f",
      "학과": "#457b9d",
      "동아리": "#f4a261"
    };

    const orgLabels = {
      "총학생회": "총",
      "단과대": "단",
      "학과": "학",
      "동아리": "동"
    };

    const mainSelect = document.getElementById("main-category");
    const subSelect = document.getElementById("sub-category");

    // TXT 내용이 정보창의 HTML 구조를 변경하지 않도록 처리
    function escapeHtml(value) {
      return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);
    }

    // -------------------------------------------------------
    // 2. TXT 데이터 불러오기
    // -------------------------------------------------------

    async function loadPartnerData() {
      const result = await CampusData.loadAll();
      allPartners = result.records;
      partners = allPartners.filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lng));
      updateSubCategories();
      document.getElementById('status').textContent = '제휴 ' + allPartners.length + '건 중 위치가 있는 ' + partners.length + '건을 지도에 표시합니다. 위치 미확인 정보는 맵x제휴정보에서 확인하세요.';
    }

    // -------------------------------------------------------
    // 3. Google Maps 초기화
    // -------------------------------------------------------

    async function initMap() {
      if (initializationStarted) return;
      initializationStarted = true;
      try {
        const [mapsLibrary, markerLibrary] = await Promise.all([
          google.maps.importLibrary("maps"),
          google.maps.importLibrary("marker")
        ]);

        AdvancedMarkerElement =
          markerLibrary.AdvancedMarkerElement;

        PinElement = markerLibrary.PinElement;

        // 한양대학교 ERICA 주변 지도
        map = new mapsLibrary.Map(
          document.getElementById("map"),
          {
            center: {
              lat: 37.2972,
              lng: 126.8350
            },
            zoom: 16,

            // 테스트용 지도 ID
            // 배포 시 본인 Google Cloud 지도 ID 권장
            mapId: window.CAMPUS_CONFIG.mapId || "DEMO_MAP_ID"
          }
        );

        currentInfoWindow = new mapsLibrary.InfoWindow();

        // TXT 불러오기
        await loadPartnerData();

        // 마커 표시
        filterAndRender();
        startLocationTracking();

      } catch (error) {
        console.error("지도 초기화 오류:", error);

        document.getElementById('status').textContent = '지도를 불러오지 못했습니다. API 설정과 TXT 파일 경로를 확인하세요. ' + error.message;
      }
    }

    // -------------------------------------------------------
    // 4. TXT 기반 하위 카테고리 생성
    // -------------------------------------------------------

    function updateSubCategories() {
      const selectedMain = mainSelect.value;

      subSelect.innerHTML =
        '<option value="ALL">전체 항목</option>';

      if (selectedMain === "ALL") {
        subSelect.disabled = true;
        return;
      }

      subSelect.disabled = false;

      // TXT에 존재하는 제휴 단체명 자동 추출
      const names = [
        ...new Set(
          allPartners
            .filter(item => item.orgType === selectedMain)
            .map(item => item.orgName)
        )
      ].sort((a, b) => a.localeCompare(b, "ko"));

      names.forEach(name => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        subSelect.appendChild(option);
      });
    }

    // -------------------------------------------------------
    // 5. 정보창 HTML 생성
    // -------------------------------------------------------

    function makeInfoWindowContent(store) {
      const first = store.partnerships[0];

      const additionalCount =
        store.partnerships.length - 1;

      // 동일 가게가 여러 단체와 제휴할 수도 있음
      const benefitSections = store.partnerships.map(p => `
        <div class="info-section">
          ${store.partnerships.length > 1 ? `<h3>${escapeHtml(p.name)}</h3>` : ''}

          ${store.partnerships.length > 1 ? `
            <span class="header-tag tag-${p.orgType}">
              ${escapeHtml(p.orgType)} |
              ${escapeHtml(p.orgName)}
            </span>
          ` : ""}

          <div class="info-title">🎁 제휴 혜택</div>
          <div class="benefit-text">
            ${escapeHtml(p.benefit)}
          </div>

          <div class="info-title">📋 적용 조건</div>
          <div class="condition-text">
            ${escapeHtml(p.condition || '원문 혜택에 포함된 조건을 확인하세요.')}
          </div>

          <div class="info-title">📅 제휴 기간</div>
          <div class="period-text">
            ${escapeHtml(p.period || '원본 TXT에 기간 정보 없음')}
          </div>

        </div>
      `).join("");

      return `
        <div class="benefit-card">

          <span class="header-tag tag-${first.orgType}">
            ${escapeHtml(first.orgType)} |
            ${escapeHtml(first.orgName)}
            ${additionalCount > 0
              ? `외 ${additionalCount}건`
              : ""}
          </span>

          <h3>${escapeHtml(store.name)}</h3>

          <div class="category">
            ${escapeHtml(store.category)}
          </div>

          ${benefitSections}

        </div>
      `;
    }

    // -------------------------------------------------------
    // 6. Google Maps 마커 생성 및 필터링
    // -------------------------------------------------------

    function filterAndRender() {
      if (!map) return;

      const mainVal = mainSelect.value;
      const subVal = subSelect.value;

      // 기존 마커 제거
      currentMarkers.forEach(marker => {
        marker.map = null;
      });

      currentMarkers = [];
      currentInfoWindow.close();

      // 선택한 단체 기준으로 필터
      const filtered = partners.filter(item => {
        const matchMain =
          mainVal === "ALL" ||
          item.orgType === mainVal;

        const matchSub =
          subVal === "ALL" ||
          item.orgName === subVal;

        return matchMain && matchSub;
      });

      // 같은 가게 ID의 복수 제휴를 하나의 마커로 묶기
      const groupedStores = new Map();

      filtered.forEach(item => {
        const positionKey = item.lat + ',' + item.lng;
        if (!groupedStores.has(positionKey)) {
          groupedStores.set(positionKey, {
            id: item.id,
            name: item.name,
            category: item.category,
            lat: item.lat,
            lng: item.lng,
            partnerships: []
          });
        }

        groupedStores.get(positionKey).partnerships.push(item);
      });

      // Google Maps 마커 생성
      groupedStores.forEach(store => {
        store.name = [...new Set(store.partnerships.map(p => p.name))].join(' / ');
        store.category = [...new Set(store.partnerships.map(p => p.category).filter(Boolean))].join(' / ');
        const types = [
          ...new Set(
            store.partnerships.map(p => p.orgType)
          )
        ];

        const type =
          types.length === 1 ? types[0] : "복수";

        const pinColor =
          orgColors[type] || "#64748b";

        const pinLabel =
          orgLabels[type] || "+";

        const pin = new PinElement({
          background: pinColor,
          borderColor: "#ffffff",
          glyphColor: "#ffffff",
          glyphText: pinLabel
        });

        const marker = new AdvancedMarkerElement({
          position: {
            lat: store.lat,
            lng: store.lng
          },
          map: map,
          title: store.name,
          content: pin,
          gmpClickable: true
        });

        currentMarkers.push(marker);

        // 마커 클릭 시 Google InfoWindow 표시
        marker.addEventListener("gmp-click", () => {
          currentInfoWindow.close();

          currentInfoWindow.setContent(
            makeInfoWindowContent(store)
          );

          currentInfoWindow.open({
            map: map,
            anchor: marker
          });
        });
      });
    }

    // -------------------------------------------------------
    // 7. 드롭다운 이벤트
    // -------------------------------------------------------

    mainSelect.addEventListener("change", function() {
      updateSubCategories();
      filterAndRender();
    });

    subSelect.addEventListener("change", filterAndRender);

    let watchId = null;
    let userMarker = null;
    function stopLocationTracking() {
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    function startLocationTracking() {
      const status = document.getElementById('location-status');
      if (!navigator.geolocation || !window.isSecureContext) {
        status.textContent = '현재 위치는 HTTPS 또는 localhost에서 위치 권한을 허용해야 표시됩니다.';
        return;
      }
      if (watchId !== null) return;
      // Reuse the original map/map.js watchPosition behavior with the home's marker library.
      userMarker ??= new AdvancedMarkerElement({ map, title: '내 현재 위치' });
      status.textContent = '현재 위치 확인 중…';
      watchId = navigator.geolocation.watchPosition(position => {
        userMarker.position = { lat: position.coords.latitude, lng: position.coords.longitude };
        userMarker.map = map;
        status.textContent = '';
      }, error => {
        userMarker.map = null;
        status.textContent = error.code === 1 ? '위치 권한이 거부되어 현재 위치를 표시하지 않습니다. 제휴 지도는 계속 이용할 수 있습니다.' : '현재 위치를 확인하지 못했습니다. 기기의 위치 설정을 확인하세요.';
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
    }
    window.addEventListener('pagehide', stopLocationTracking);
    window.addEventListener('pageshow', event => { if (event.persisted && map) startLocationTracking(); });

    // Google Maps 로드 후 호출할 함수
    window.initMap = initMap;

  
