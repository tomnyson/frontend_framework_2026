const GSI_SRC = 'https://accounts.google.com/gsi/client'
let scriptPromise = null

/** Nạp script Google Identity Services đúng 1 lần. */
export function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google)
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GSI_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve(window.google)
    script.onerror = () => {
      scriptPromise = null
      reject(new Error('Không tải được Google Sign-In'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

/**
 * Vẽ nút "Sign in with Google" vào element.
 * @param {HTMLElement} element
 * @param {{ clientId: string, onCredential: (credential: string) => void, width?: number }} options
 */
export async function renderGoogleButton(element, { clientId, onCredential, width = 320 }) {
  const google = await loadGoogleIdentity()
  google.accounts.id.initialize({
    client_id: clientId,
    callback: (response) => onCredential(response.credential)
  })
  google.accounts.id.renderButton(element, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'pill',
    locale: 'vi',
    width
  })
}
