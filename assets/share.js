(() => {
  const button = document.getElementById('share-project')
  const status = document.getElementById('share-status')
  const manual = document.getElementById('share-manual')
  const input = manual.querySelector('input')
  const url = document.querySelector('link[rel="canonical"]').href

  input.value = url
  button.hidden = false
  button.addEventListener('click', async () => {
    status.textContent = ''
    manual.hidden = true
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({title: document.title, url})
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      status.textContent = 'Ссылка на проект скопирована.'
    } catch {
      manual.hidden = false
      input.focus()
      input.select()
    }
  })
})()
