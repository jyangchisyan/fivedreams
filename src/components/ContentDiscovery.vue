<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const recentArticles = ref([])
const searchResults = ref([])
const isLoading = ref(false)
const loadError = ref(false)
const query = ref(new URLSearchParams(window.location.search).get('q') || '')
let searchWorker
let searchTimer
let workerReady = false
let requestId = 0

const resultSummary = computed(() => {
  if (!query.value.trim()) return ''
  if (isLoading.value) return '正在載入文章索引…'
  return searchResults.value.length ? `顯示最相關的 ${searchResults.value.length} 篇文章` : '找不到相符文章，請嘗試其他關鍵字。'
})

const formatDate = (date) => date ? date.replaceAll('-', '.') : '歷史收藏'
const articleHref = (href) => new URL(href.replace(/^\//, ''), document.baseURI).href

const runSearch = () => {
  if (!workerReady || !query.value.trim()) return
  requestId += 1
  isLoading.value = true
  searchWorker.postMessage({ type: 'search', query: query.value, requestId })
}

const loadSearchIndex = () => {
  if (searchWorker) return
  isLoading.value = true
  searchWorker = new Worker(new URL('../search.worker.js', import.meta.url), { type: 'module' })
  searchWorker.addEventListener('message', ({ data }) => {
    if (data.type === 'ready') {
      workerReady = true
      isLoading.value = false
      runSearch()
    } else if (data.type === 'error') {
      loadError.value = true
      isLoading.value = false
    } else if (data.type === 'results' && data.requestId === requestId) {
      searchResults.value = data.results
      isLoading.value = false
    }
  })
  searchWorker.postMessage({ type: 'init', url: `${import.meta.env.BASE_URL}content-index.json` })
}

watch(query, () => {
  window.clearTimeout(searchTimer)
  if (!query.value.trim()) {
    searchResults.value = []
    return
  }
  loadSearchIndex()
  searchTimer = window.setTimeout(runSearch, 180)
})

onMounted(async () => {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}recent-content.json`)
    if (!response.ok) throw new Error('Unable to load recent content')
    const data = await response.json()
    recentArticles.value = data.articles
    if (query.value) await loadSearchIndex()
  } catch {
    loadError.value = true
  }
})

onBeforeUnmount(() => {
  window.clearTimeout(searchTimer)
  searchWorker?.terminate()
})
</script>

<template>
  <section id="search" class="section search-section">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Search the archive</p>
        <h2>搜尋全站文章</h2>
      </div>
      <p class="section-text">輸入人物、事件或主題，搜尋五夢網保存的完整文章內容。</p>
    </div>

    <label class="search-box">
      <span>文章關鍵字</span>
      <input v-model="query" type="search" placeholder="例如：愛因斯坦、蒸汽機、偵探小說" autocomplete="off" @focus="loadSearchIndex" @input="loadSearchIndex" />
    </label>

    <p v-if="loadError" class="search-status error" role="alert">文章索引暫時無法載入，請稍後再試。</p>
    <p v-else class="search-status" aria-live="polite">{{ resultSummary }}</p>

    <div v-if="query.trim() && searchResults.length" class="article-grid search-results">
      <a v-for="article in searchResults" :key="article.href" :href="articleHref(article.href)" class="article-card">
        <div class="article-meta"><span>{{ article.section || '五夢網' }}</span><time>{{ formatDate(article.date) }}</time></div>
        <h3>{{ article.title }}</h3>
        <p>{{ article.description }}</p>
        <strong class="inline-link">閱讀文章 →</strong>
      </a>
    </div>
  </section>

  <section v-if="!query.trim()" class="section">
    <div class="section-heading">
      <div><p class="eyebrow">From the archive</p><h2>典藏新選</h2></div>
      <p class="section-text">從歷史典藏中重新發現值得閱讀的文章。</p>
    </div>
    <div class="article-grid">
      <a v-for="article in recentArticles" :key="article.href" :href="articleHref(article.href)" class="article-card">
        <div class="article-meta"><span>{{ article.section || '五夢網' }}</span><time>{{ formatDate(article.date) }}</time></div>
        <h3>{{ article.title }}</h3>
        <p>{{ article.description }}</p>
      </a>
    </div>
  </section>
</template>
