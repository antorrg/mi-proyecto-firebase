import { useEffect } from 'react'

const DEFAULT_TITLE = 'Antorrg | Desarrollo web en Node.js, React y TypeScript'
const DEFAULT_DESCRIPTION =
  'Antorrg servicios web. Desarrollo de páginas web, aplicaciones y servidores modernos en Node.js, React y TypeScript: rápidos, seguros y escalables.'

function setMetaTag(selector: string, attrName: string, attrValue: string, content: string) {
  let meta = document.querySelector<HTMLMetaElement>(selector)
  if (!meta) {
    meta = document.createElement('meta')
    meta.setAttribute(attrName, attrValue)
    document.head.appendChild(meta)
  }
  meta.setAttribute('content', content)
}

export function usePageMeta(title?: string, description?: string) {
  useEffect(() => {
    const nextTitle = title?.trim() || DEFAULT_TITLE
    const nextDescription = description?.trim() || DEFAULT_DESCRIPTION

    document.title = nextTitle
    setMetaTag('meta[name="description"]', 'name', 'description', nextDescription)
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', nextTitle)
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', nextDescription)
  }, [title, description])
}
