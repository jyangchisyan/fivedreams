const normalize = (value = '') => value.toLocaleLowerCase('zh-Hant').replace(/\s+/g, '')

let articles = []

const rankArticles = (query) => {
  const keyword = normalize(query)
  if (!keyword) return []

  return articles
    .map((article) => {
      let score = 0
      if (article.search.title === keyword) score += 100
      if (article.search.title.includes(keyword)) score += 50
      if (article.search.section.includes(keyword)) score += 20
      if (article.search.description.includes(keyword)) score += 12
      if (article.search.content.includes(keyword)) score += 5
      return { article, score }
    })
    .filter((result) => result.score > 0)
    .sort((left, right) => right.score - left.score || right.article.date.localeCompare(left.article.date))
    .slice(0, 12)
    .map(({ article }) => {
      const { search, content, ...result } = article
      const matchAt = content.toLocaleLowerCase('zh-Hant').indexOf(query.trim().toLocaleLowerCase('zh-Hant'))
      if (matchAt >= 0) {
        const start = Math.max(0, matchAt - 45)
        result.description = `${start ? '…' : ''}${content.slice(start, start + 150)}${content.length > start + 150 ? '…' : ''}`
      }
      return result
    })
}

self.addEventListener('message', async ({ data }) => {
  if (data.type === 'init') {
    try {
      const response = await fetch(data.url)
      if (!response.ok) throw new Error('Unable to load content index')
      const payload = await response.json()
      articles = payload.articles.map((article) => ({
        ...article,
        search: {
          title: normalize(article.title),
          section: normalize(article.section),
          description: normalize(article.description),
          content: normalize(article.content),
        },
      }))
      self.postMessage({ type: 'ready' })
    } catch {
      self.postMessage({ type: 'error' })
    }
    return
  }

  if (data.type === 'search') {
    self.postMessage({ type: 'results', requestId: data.requestId, results: rankArticles(data.query) })
  }
})
