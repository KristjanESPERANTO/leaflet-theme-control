import { Control, DomEvent, DomUtil } from 'leaflet'
import { DEFAULT_THEMES } from './leaflet-theme-control-themes.js'
import { ThemeEditor } from './leaflet-theme-editor.js'

/**
 * ThemeControl - Leaflet control for switching visual themes
 *
 * Supports multiple themes using CSS filters:
 * - Light (default)
 * - Dark (inverted colors)
 * - Grayscale (black & white)
 * - Custom themes via options
 */
export class ThemeControl extends Control {
  static {
    this.mergeOptions({
      position: 'topright',
      themes: null, // Will be set to a copy of DEFAULT_THEMES in the constructor
      defaultTheme: 'light',
      storageKey: 'leaflet-theme',
      detectSystemTheme: true,
      cssSelector: '.leaflet-tile-pane',
      addButton: true, // Add UI button to map (set to false for programmatic control only)
      enableEditor: false, // Enable theme editor UI
      onChange: null,
      getLabel: null, // Function to get translated theme labels: (themeKey) => string
      getEditorLabels: null, // Function to get translated editor UI labels: (key) => string
      panelPosition: 'topright', // Position of the editor panel: 'topright', 'topleft', 'bottomright', 'bottomleft'
      panelZIndex: 1000, // Z-index for editor panel
    })
  }

  constructor(options) {
    super(options)

    // Create shallow copies of themes to avoid mutating the source objects
    this.options.themes = this._shallowCopyThemes(
      this.options.themes || DEFAULT_THEMES,
    )

    // Store original themes for reset functionality in editor
    // This ensures reset uses user-provided values, not DEFAULT_THEMES
    this.originalThemes = {}
    for (const [key, theme] of Object.entries(this.options.themes)) {
      this.originalThemes[key] = {
        filter: theme.filter,
        controlStyle: theme.controlStyle,
      }
    }

    this.root = document.documentElement
    this.savedTheme = this._loadSavedTheme()

    this._setupLifecycleListeners()

    // Initialize theme editor if enabled
    if (this.options.enableEditor) {
      this.editor = new ThemeEditor(this)
    }

    // Set initial theme
    const initialTheme = this._determineInitialTheme()
    this.currentTheme = initialTheme
    this._applyTheme(initialTheme, false)
  }

  _setupLifecycleListeners() {
    this._abortController = new AbortController()
    this._setupLanguageObserver()

    if (this.options.detectSystemTheme) {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      this.prefersDark = mediaQuery.matches

      mediaQuery.addEventListener('change', (e) => {
        if (!this.savedTheme) {
          this.setTheme(e.matches ? 'dark' : this.options.defaultTheme, false)
        }
      }, { signal: this._abortController.signal })
    }
    else {
      this.prefersDark = false
    }
  }

  _determineInitialTheme() {
    // 1. Check localStorage
    if (this.savedTheme && this.options.themes[this.savedTheme]) {
      return this.savedTheme
    }

    // 2. Check system preference (if enabled)
    if (this.options.detectSystemTheme && this.prefersDark && this.options.themes.dark) {
      return 'dark'
    }

    // 3. Use default
    return this.options.defaultTheme
  }

  onAdd(map) {
    this.map = map

    if (this._abortController.signal.aborted) {
      this._setupLifecycleListeners()
    }

    if (this.options.enableEditor && !this.editor) {
      this.editor = new ThemeEditor(this)
    }

    // Add theme selector panel to map container if editor enabled
    if (this.options.enableEditor && this.editor) {
      const panel = this.editor.createPanel()
      map.getContainer().appendChild(panel)
    }

    // Return empty container if no button should be added
    if (!this.options.addButton) {
      const container = DomUtil.create('div', 'leaflet-control-theme-hidden')
      container.style.display = 'none'
      return container
    }

    const container = DomUtil.create('div', 'leaflet-bar leaflet-control-theme')
    const button = DomUtil.create('button', 'leaflet-control-theme-button', container)

    button.type = 'button'
    this._updateButton(button, this.currentTheme)

    // Store button reference for updates
    this.button = button

    // Event listener - inline arrow function (no need to store reference)
    DomEvent.on(button, 'click', (event) => {
      DomEvent.stop(event)

      if (this.options.enableEditor && this.editor) {
        this.editor.openThemeSelector()
      }
      else {
        this._cycleTheme()
      }
    })

    return container
  }

  onRemove() {
    // Abort all event listeners
    this._abortController.abort()

    // Disconnect language observer
    if (this._langObserver) {
      this._langObserver.disconnect()
      this._langObserver = null
    }

    // Cleanup editor
    if (this.editor) {
      this.editor.cleanup()
      this.editor = null
    }

    this.button = null
    this.map = null
  }

  _setupLanguageObserver() {
    // Watch for changes to html[lang] attribute
    this._langObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.attributeName === 'lang') {
          // Language changed, update button label
          this.updateButtonLabel()
          break
        }
      }
    })

    // Observe the html element for lang attribute changes
    this._langObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang'],
    })
  }

  _updateButton(button, themeKey) {
    if (!button) return // No button if addButton: false

    const theme = this.options.themes[themeKey]
    const label = this._getThemeLabel(themeKey)

    // Get translated button prefix or use default
    let buttonPrefix = 'Theme'
    if (this.options.getEditorLabels) {
      const translated = this.options.getEditorLabels('themeButton')
      if (translated && translated !== 'themeButton') {
        buttonPrefix = translated
      }
    }

    const fullLabel = `${buttonPrefix}: ${label}`
    button.setAttribute('aria-label', fullLabel)
    button.title = fullLabel
    button.textContent = theme.icon || '🎨'
  }

  /**
   * Update button label (useful for language changes)
   * Call this method after changing language to update the button's aria-label and title
   */
  updateButtonLabel() {
    this._updateButton(this.button, this.currentTheme)
  }

  _getThemeLabel(themeKey) {
    // Use custom label function if provided
    if (this.options.getLabel) {
      return this.options.getLabel(themeKey)
    }

    // Use theme's built-in label
    const theme = this.options.themes[themeKey]
    return theme.label || themeKey
  }

  _cycleTheme() {
    const themeKeys = Object.keys(this.options.themes)
    const currentIndex = themeKeys.indexOf(this.currentTheme)
    const nextIndex = (currentIndex + 1) % themeKeys.length
    const nextTheme = themeKeys[nextIndex]

    this.setTheme(nextTheme)
  }

  setTheme(themeKey, save = true) {
    if (!this.options.themes[themeKey]) {
      console.warn(`Theme "${themeKey}" not found`)
      return
    }

    if (save) {
      this.savedTheme = themeKey
    }

    this.currentTheme = themeKey
    this._applyTheme(themeKey, save)
    this._updateButton(this.button, themeKey)
  }

  _applyTheme(themeKey, save = true) {
    const theme = this.options.themes[themeKey]

    // Set data-theme attribute on root
    this.root.setAttribute('data-theme', themeKey)

    // Set control style (light or dark controls)
    const controlStyle = theme.controlStyle || 'light'
    this.root.setAttribute('data-control-style', controlStyle)

    // Apply theme classes to root and control container
    this._applyThemeClasses(this.root, theme)
    if (this.map) {
      const controlContainer = this.map.getContainer().querySelector('.leaflet-control-container')
      if (controlContainer) {
        this._applyThemeClasses(controlContainer, theme)
      }
    }

    // Apply CSS filter to map tiles
    const mapElements = document.querySelectorAll(this.options.cssSelector)
    mapElements.forEach((el) => {
      if (theme.filter) {
        el.style.filter = theme.filter
      }
      else {
        el.style.filter = ''
      }
    })

    // Collect all selectors from all themes to clear filters first
    const allSelectors = new Set()
    Object.values(this.options.themes).forEach((t) => {
      if (t.applyToSelectors) {
        const selectors = Array.isArray(t.applyToSelectors)
          ? t.applyToSelectors
          : [t.applyToSelectors]
        selectors.forEach(s => allSelectors.add(s))
      }
    })

    // Clear filters from all possible selectors
    allSelectors.forEach((selector) => {
      const elements = document.querySelectorAll(selector)
      elements.forEach((el) => {
        el.style.filter = ''
      })
    })

    // Apply CSS filter to additional custom selectors (if specified in current theme)
    if (theme.applyToSelectors) {
      const selectors = Array.isArray(theme.applyToSelectors)
        ? theme.applyToSelectors
        : [theme.applyToSelectors]

      selectors.forEach((selector) => {
        const elements = document.querySelectorAll(selector)
        elements.forEach((el) => {
          if (theme.filter) {
            el.style.filter = theme.filter
          }
        })
      })
    }

    // Save to localStorage
    if (save) {
      this._saveSavedTheme(themeKey)
    }

    // Trigger onChange callback
    if (this.options.onChange) {
      this.options.onChange(themeKey, theme)
    }
  }

  /**
   * Load and validate the persisted theme key.
   * @returns {string|null} Valid saved theme key or null
   */
  _loadSavedTheme() {
    try {
      const savedTheme = localStorage.getItem(this.options.storageKey)
      if (!savedTheme) return null
      if (this.options.themes[savedTheme]) return savedTheme

      localStorage.removeItem(this.options.storageKey)
    }
    catch (error) {
      console.error('Failed to load saved theme:', error)
    }

    return null
  }

  /**
   * Persist a theme key without interrupting theme application on failure.
   * @param {string} themeKey - Theme key to persist
   */
  _saveSavedTheme(themeKey) {
    try {
      localStorage.setItem(this.options.storageKey, themeKey)
    }
    catch (error) {
      console.error('Failed to save theme:', error)
    }
  }

  /**
   * Shallow-copy each theme object from the given source.
   * @param {object} source - Theme map to copy
   * @returns {object} New object with copied themes
   */
  _shallowCopyThemes(source) {
    return Object.fromEntries(
      Object.entries(source).map(([key, theme]) => [key, { ...theme }]),
    )
  }

  /**
   * Remove all theme classes from an element, then add the active one.
   * @param {HTMLElement} el - Target element
   * @param {object} theme - Currently active theme config
   */
  _applyThemeClasses(el, theme) {
    for (const t of Object.values(this.options.themes)) {
      if (t.className) el.classList.remove(t.className)
    }
    if (theme.className) el.classList.add(theme.className)
  }

  getCurrentTheme() {
    return this.currentTheme
  }

  getThemes() {
    return this.options.themes
  }
}

export { DEFAULT_THEMES }
