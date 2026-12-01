(async function () {
  const list = document.getElementById('unmapped-list');
  try {
    const { records } = await CampusData.loadAll();
    for (const item of records.filter(r => r.lat === undefined)) {
      const article = document.createElement('article');
      article.className = 'article-card';
      const title = document.createElement('h3');
      title.textContent = item.name + ' | ' + item.orgName;
      const benefit = document.createElement('p');
      benefit.style.whiteSpace = 'pre-line';
      benefit.textContent = item.benefit;
      const detail = document.createElement('p');
      detail.textContent = item.reason + (item.locationText ? ' (' + item.locationText + ')' : '');
      const source = document.createElement('a');
      source.href = './data/original/' + encodeURIComponent(item.sourceFile);
      source.textContent = '원본: ' + item.sourceFile + ' ' + item.sourceLine + '행';
      article.append(title, benefit, detail, source);
      list.appendChild(article);
    }
  } catch (error) { list.textContent = 'TXT 제휴 정보를 불러오지 못했습니다. ' + error.message; }
})();
