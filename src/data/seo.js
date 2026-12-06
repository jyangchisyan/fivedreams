import { categories } from './site.js'

export const seoEntries = [
  {
    path: '/',
    title: '五夢網｜探索知識、人物與故事',
    description: '搜尋五夢網數千篇科學、文化、生活、人物與文學典藏，發現典藏新選與精選文章。',
  },
  {
    path: '/categories/',
    title: '主題分類｜五夢網',
    description: '依科學、生活、財經、人物與文學等主題瀏覽五夢網文章典藏。',
  },
  {
    path: '/featured/',
    title: '精選內容｜五夢網',
    description: '閱讀五夢網編選的特色專題與內容入口。',
  },
  {
    path: '/archive/',
    title: '歷史檔案｜五夢網',
    description: '瀏覽五夢網保存的歷史站台與內容檔案。',
  },
  ...categories.map((category) => ({
    path: `/categories/${category.slug}/`,
    title: `${category.title}｜五夢網`,
    description: category.summary,
  })),
]

export const seoByPath = Object.fromEntries(seoEntries.map((entry) => [entry.path, entry]))
