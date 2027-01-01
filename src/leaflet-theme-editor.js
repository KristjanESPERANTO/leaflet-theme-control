import { DomEvent, DomUtil } from 'leaflet'
import { DEFAULT_THEMES } from './leaflet-theme-control-themes.js'

/** Default editor UI labels (allocated once, reused on every _getLabel call) */
const DEFAULT_LABELS = {
  selectTheme: 'Select Theme',
  customize: 'Customize',
  close: 'Close',
  back: 'Back',
  resetToDefault: 'Reset to Default',
  customizeTheme: 'Customize this theme',
  customBadge: 'Custom',
  controlStyle: 'Control Style',
  lightControls: 'Light',
  darkControls: 'Dark',
  invert: 'Invert',
  hueRotate: 'Hue Rotate',
  saturate: 'Saturate',
  brightness: 'Brightness',
  contrast: 'Contrast',
  sepia: 'Sepia',
  grayscaleFilter: 'Grayscale',
  themeButton: 'Theme',
}

/**
 * Filter definitions: key → { cssName, regex, defaultValue }
 * Used by both _parseFilterString and _isThemeModified.
 */
const FILTER_DEFS = [
  { key: 'invert', css: 'invert', default: 0 },
  { key: 'hueRotate', css: 'hue-rotate', default: 0, unit: 'deg' },
  { key: 'saturate', css: 'saturate', default: 1 },
  { key: 'brightness', css: 'brightness', default: 1 },
  { key: 'contrast', css: 'contrast', default: 1 },
  { key: 'sepia', css: 'sepia', default: 0 },
  { key: 'grayscale', css: 'grayscale', default: 0 },
]

// Pre-compiled regexes (one per filter, built from FILTER_DEFS)
const FILTER_REGEXES = FILTER_DEFS.map(({ css, unit }) => {
  const unitPattern = unit ? unit : ''
  return new RegExp(`${css}\\(([\\d.]+)${unitPattern}\\)`)
})

/**
 * ThemeEditor - UI for selecting and editing themes
 *
 * Provides a theme selector with individual theme editors.
 * Allows users to customize CSS filters for each theme with sliders
 * and save preferences to localStorage.
 */
export class ThemeEditor {
  constructor(themeControl) {
    this.themeControl = themeControl
    this.panel = null
    this.isOpen = false
    this.currentView = 'selector' // 'selector' or 'editor'
    this.editingTheme = null
    this.returnFocus = null

    // AbortController for automatic event cleanup
    this._abortController = new AbortController()

    // Storage key for custom filters
    this.storageKey = `${themeControl.options.storageKey}-custom-filters`

    // Load custom filters from localStorage
    this.customFilters = this._loadCustomFilters()

    // Apply custom filters to themes
    this._applyCustomFilters()
  }

  /**
   * Create DOM element with children (like React's createElement)
   * @param {string} tag - HTML tag name
   * @param {object} attrs - Attributes (class, id, data-*, aria-*, etc)
   * @param {...(Node|string)} children - Child nodes or text
   * @returns {HTMLElement} Created element
   */
  _el(tag, attrs = {}, ...children) {
    const element = document.createElement(tag)

    // Set attributes
    Object.entries(attrs).forEach(([key, value]) => {
      if (key === 'className') {
        element.className = value
      }
      else if (key.startsWith('data-')) {
        element.setAttribute(key, value)
      }
      else if (key.startsWith('aria-')) {
        element.setAttribute(key, value)
      }
      else {
        element[key] = value
      }
    })

    // Append children
    children.forEach((child) => {
      if (typeof child === 'string') {
        element.appendChild(document.createTextNode(child))
      }
      else if (child instanceof Node) {
        element.appendChild(child)
      }
    })

    return element
  }

  _loadCustomFilters() {
    try {
      const stored = localStorage.getItem(this.storageKey)
      if (!stored) return {}

      const customFilters = JSON.parse(stored)
      if (!customFilters || typeof customFilters !== 'object' || Array.isArray(customFilters)) {
        return {}
      }

      return Object.fromEntries(Object.entries(customFilters).filter(([, custom]) => (
        custom && typeof custom === 'object' && !Array.isArray(custom)
      )))
    }
    catch (e) {
      console.error('Failed to load custom filters:', e)
      return {}
    }
  }

  _saveCustomFilters() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.customFilters))
    }
    catch (e) {
      console.error('Failed to save custom filters:', e)
    }
  }

  _applyCustomFilters() {
    Object.keys(this.customFilters).forEach((themeKey) => {
      if (this.themeControl.options.themes[themeKey]) {
        const custom = this.customFilters[themeKey]
        this.themeControl.options.themes[themeKey].filter = this._buildFilterString(custom)

        // Apply control style if saved
        if (custom.controlStyle) {
          this.themeControl.options.themes[themeKey].controlStyle = custom.controlStyle
        }
      }
    })
  }

  createPanel() {
    const panel = DomUtil.create('div', 'leaflet-theme-panel')
    panel.style.display = 'none'
    panel.setAttribute('role', 'dialog')
    panel.setAttribute('aria-modal', 'true')
    panel.setAttribute('aria-labelledby', 'theme-panel-title')

    // Apply position and z-index from options
    const position = this.themeControl.options.panelPosition || 'topright'
    panel.setAttribute('data-position', position)
    panel.style.zIndex = this.themeControl.options.panelZIndex || 1000

    // Prevent map interactions when using the panel
    DomEvent.disableClickPropagation(panel)
    DomEvent.disableScrollPropagation(panel)

    this.panel = panel

    // Handle modal keyboard behavior for the lifetime of the panel
    document.addEventListener('keydown', (e) => {
      if (!this.isOpen) return

      if (e.key === 'Escape') {
        this.close()
        return
      }

      if (e.key !== 'Tab') return

      const focusable = Array.from(panel.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'))
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const focusIsOutside = !panel.contains(document.activeElement)

      if (focusIsOutside || (!e.shiftKey && document.activeElement === last)) {
        e.preventDefault()
        first?.focus()
      }
      else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      }
    }, { signal: this._abortController.signal })

    return panel
  }

  _getLabel(key) {
    // Use custom label function if provided
    if (this.themeControl.options.getEditorLabels) {
      return this.themeControl.options.getEditorLabels(key)
    }

    return DEFAULT_LABELS[key] || key
  }

  openThemeSelector() {
    if (!this.panel) return

    if (!this.isOpen) {
      this.returnFocus = document.activeElement !== document.body
        ? document.activeElement
        : this.themeControl.button
    }
    this.isOpen = true
    this.currentView = 'selector'
    this.panel.style.display = 'block'
    this._renderThemeSelector()

    // Focus the selected theme
    setTimeout(() => {
      const selected = this.panel.querySelector('.theme-select-btn[aria-checked="true"]')
      if (selected) selected.focus()
    }, 50)
  }

  openThemeEditor(themeKey) {
    if (!this.panel || !this.themeControl.options.themes[themeKey]) return

    if (!this.isOpen) {
      this.returnFocus = document.activeElement !== document.body
        ? document.activeElement
        : this.themeControl.button
    }
    this.isOpen = true
    this.panel.style.display = 'block'
    this.currentView = 'editor'
    this.editingTheme = themeKey
    this._renderThemeEditor(themeKey)

    // Focus first slider
    setTimeout(() => {
      const firstSlider = this.panel.querySelector('input[type="range"]')
      if (firstSlider) firstSlider.focus()
    }, 50)
  }

  // Alias for easier API usage
  open() {
    this.openThemeSelector()
  }

  close() {
    if (!this.panel) return

    const returnFocus = this.returnFocus
    this.isOpen = false
    this.panel.style.display = 'none'
    this.currentView = 'selector'
    this.editingTheme = null
    this.returnFocus = null

    if (returnFocus?.isConnected) {
      returnFocus.focus()
    }
  }

  _isThemeModified(themeKey) {
    // Check if theme has custom filters saved
    if (!this.customFilters[themeKey]) {
      return false
    }

    // Get default theme from DEFAULT_THEMES
    const defaultTheme = DEFAULT_THEMES[themeKey]
    if (!defaultTheme) {
      // Custom theme not in defaults - consider it modified
      return true
    }

    // Parse default filter and compare with custom
    const defaultValues = this._parseFilterString(defaultTheme.filter)
    const customValues = this.customFilters[themeKey]

    // Check if any filter value differs from default
    const filterKeys = ['invert', 'hueRotate', 'saturate', 'brightness', 'contrast', 'sepia', 'grayscale']
    const filtersModified = filterKeys.some((key) => {
      const defaultVal = defaultValues[key]
      const customVal = customValues[key] !== undefined ? customValues[key] : defaultVal
      return Math.abs(customVal - defaultVal) > 0.01 // Use small epsilon for float comparison
    })

    // Check if control style differs
    const controlStyleModified = customValues.controlStyle && customValues.controlStyle !== defaultTheme.controlStyle

    return filtersModified || controlStyleModified
  }

  cleanup() {
    // Close panel if open
    if (this.isOpen) {
      this.close()
    }

    // Abort all event listeners
    this._abortController.abort()

    // Remove panel from DOM
    if (this.panel && this.panel.parentNode) {
      this.panel.parentNode.removeChild(this.panel)
    }

    // Clear all references
    this.panel = null
    this.themeControl = null
    this.customFilters = null
  }

  _renderThemeSelector() {
    const currentTheme = this.themeControl.getCurrentTheme()
    const themes = this.themeControl.options.themes

    // Build panel header
    const header = this._createPanelHeader(this._getLabel('selectTheme'))

    // Build theme rows
    const body = this._el('div', {
      'className': 'theme-panel-body',
      'role': 'radiogroup',
      'aria-label': this._getLabel('selectTheme'),
    })
    Object.keys(themes).forEach((themeKey) => {
      const row = this._createThemeRow(themeKey, themes[themeKey], themeKey === currentTheme)
      body.appendChild(row)
    })

    // Replace panel content
    this.panel.replaceChildren(header, body)

    // Attach event listeners
    this._attachSelectorListeners()
  }

  _createPanelHeader(title, showBackButton = false) {
    const header = this._el('div', { className: 'theme-panel-header' })

    if (showBackButton) {
      const backBtn = this._el('button', {
        'className': 'theme-panel-back',
        'aria-label': this._getLabel('back'),
      }, '←')
      header.appendChild(backBtn)
    }

    const h3 = this._el('h3', { id: 'theme-panel-title' }, title)
    header.appendChild(h3)

    const closeBtn = this._el('button', {
      'className': 'theme-panel-close',
      'aria-label': this._getLabel('close'),
    }, '×')
    header.appendChild(closeBtn)

    return header
  }

  _createThemeRow(themeKey, theme, isActive) {
    const hasCustom = this._isThemeModified(themeKey)
    const themeLabel = this.themeControl._getThemeLabel(themeKey)

    // Create select button with icon, label and badges
    const selectBtn = this._el('button', {
      'className': 'theme-select-btn',
      'data-theme': themeKey,
      'role': 'radio',
      'aria-checked': isActive ? 'true' : 'false',
      'aria-label': themeLabel,
      'tabIndex': isActive ? 0 : -1,
    })

    selectBtn.appendChild(this._el('span', { 'className': 'theme-icon', 'aria-hidden': 'true' }, theme.icon || '🎨'))
    selectBtn.appendChild(this._el('span', { className: 'theme-name' }, themeLabel))

    if (hasCustom) {
      selectBtn.appendChild(this._el('span', { className: 'theme-custom-badge' }, this._getLabel('customBadge')))
    }

    if (isActive) {
      selectBtn.appendChild(this._el('span', { 'className': 'theme-active-badge', 'aria-hidden': 'true' }, '✓'))
    }

    // Create row container
    const row = this._el('div', {
      'className': `theme-row ${isActive ? 'active' : ''}`,
      'data-theme': themeKey,
    })
    row.appendChild(selectBtn)

    // Only show edit button for the active theme
    // User needs to see the theme to edit it meaningfully
    if (isActive) {
      const editBtn = this._el('button', {
        'className': 'theme-edit-btn',
        'data-theme': themeKey,
        'aria-label': `${this._getLabel('customizeTheme')}: ${themeLabel}`,
      }, '⚙️')
      row.appendChild(editBtn)
    }

    return row
  }

  _attachSelectorListeners() {
    // Close button
    const closeBtn = this.panel.querySelector('.theme-panel-close')
    DomEvent.on(closeBtn, 'click', () => this.close())

    // Theme select buttons
    const selectBtns = this.panel.querySelectorAll('.theme-select-btn')
    selectBtns.forEach((btn, index) => {
      DomEvent.on(btn, 'click', (e) => {
        const themeKey = e.currentTarget.dataset.theme

        // Update aria-checked states
        selectBtns.forEach(b => b.setAttribute('aria-checked', 'false'))
        e.currentTarget.setAttribute('aria-checked', 'true')

        this.themeControl.setTheme(themeKey)
        this.close()
      })

      // Keyboard navigation for theme buttons
      DomEvent.on(btn, 'keydown', (e) => {
        let targetIndex
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          targetIndex = (index + 1) % selectBtns.length
        }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          targetIndex = (index - 1 + selectBtns.length) % selectBtns.length
        }
        else if (e.key === 'Home') {
          targetIndex = 0
        }
        else if (e.key === 'End') {
          targetIndex = selectBtns.length - 1
        }
        else {
          return
        }

        e.preventDefault()
        selectBtns.forEach((button) => {
          button.tabIndex = -1
        })
        selectBtns[targetIndex].tabIndex = 0
        selectBtns[targetIndex].focus()
      })
    })

    // Theme edit buttons
    const editBtns = this.panel.querySelectorAll('.theme-edit-btn')
    editBtns.forEach((btn) => {
      DomEvent.on(btn, 'click', (e) => {
        DomEvent.stop(e)
        const themeKey = e.currentTarget.dataset.theme
        this.openThemeEditor(themeKey)
      })
    })
  }

  _renderThemeEditor(themeKey) {
    const theme = this.themeControl.options.themes[themeKey]
    const themeLabel = this.themeControl._getThemeLabel(themeKey)

    // Get current filter values or defaults
    const filterValues = this.customFilters[themeKey] || this._parseFilterString(theme.filter)

    // Get control style preference - always start fresh from theme
    // Don't check customFilters first, as it may have stale data
    const controlStyle = theme.controlStyle || 'light'

    // Build panel structure
    const header = this._createPanelHeader(`${this._getLabel('customize')}: ${themeLabel}`, true)
    const body = this._createEditorBody(filterValues, controlStyle)
    const footer = this._createEditorFooter()

    // Replace panel content
    this.panel.replaceChildren(header, body, footer)

    // Attach event listeners
    this._attachEditorListeners(themeKey, filterValues, controlStyle)
  }

  _createControlStyleSelector(controlStyle) {
    const selector = this._el('div', { className: 'control-style-selector' })

    const label = this._el('label', {}, this._getLabel('controlStyle'))
    selector.appendChild(label)

    const buttonsContainer = this._el('div', { className: 'control-style-buttons' })

    const lightBtn = this._el('button', {
      'className': `control-style-btn ${controlStyle === 'light' ? 'active' : ''}`,
      'data-style': 'light',
    }, `☀️ ${this._getLabel('lightControls')}`)

    const darkBtn = this._el('button', {
      'className': `control-style-btn ${controlStyle === 'dark' ? 'active' : ''}`,
      'data-style': 'dark',
    }, `🌙 ${this._getLabel('darkControls')}`)

    buttonsContainer.appendChild(lightBtn)
    buttonsContainer.appendChild(darkBtn)
    selector.appendChild(buttonsContainer)

    return selector
  }

  _createEditorBody(filterValues, controlStyle) {
    const body = this._el('div', { className: 'theme-panel-body theme-editor-sliders' })

    // Control style selector
    body.appendChild(this._createControlStyleSelector(controlStyle))

    // Filter sliders
    body.appendChild(this._createSlider('invert', filterValues.invert ?? 0, 0, 1, 0.1))
    body.appendChild(this._createSlider('hueRotate', filterValues.hueRotate ?? 0, 0, 360, 1, '°'))
    body.appendChild(this._createSlider('saturate', filterValues.saturate ?? 1, 0, 2, 0.1))
    body.appendChild(this._createSlider('brightness', filterValues.brightness ?? 1, 0, 2, 0.1))
    body.appendChild(this._createSlider('contrast', filterValues.contrast ?? 1, 0, 2, 0.1))
    body.appendChild(this._createSlider('sepia', filterValues.sepia ?? 0, 0, 1, 0.1))
    body.appendChild(this._createSlider('grayscale', filterValues.grayscale ?? 0, 0, 1, 0.1))

    return body
  }

  _createEditorFooter() {
    const footer = this._el('div', { className: 'theme-panel-footer' })
    const resetBtn = this._el('button', { className: 'theme-editor-reset' }, this._getLabel('resetToDefault'))
    footer.appendChild(resetBtn)
    return footer
  }

  _createSlider(key, value, min, max, step, unit = '') {
    const label = this._getLabel(key)

    return this._el('div', { className: 'theme-editor-slider' }, this._el('label', { htmlFor: `slider-${key}` }, this._el('span', { className: 'slider-label' }, label), this._el('span', { 'className': 'slider-value', 'data-key': key }, `${value}${unit}`)), this._el('input', {
      'type': 'range',
      'id': `slider-${key}`,
      'data-key': key,
      'min': String(min),
      'max': String(max),
      'step': String(step),
      'value': String(value),
      'aria-label': `${label}: ${value}${unit}`,
      'aria-valuemin': String(min),
      'aria-valuemax': String(max),
      'aria-valuenow': String(value),
    }))
  }

  _attachEditorListeners(themeKey, initialValues, initialControlStyle) {
    // Back button
    const backBtn = this.panel.querySelector('.theme-panel-back')
    DomEvent.on(backBtn, 'click', () => this.openThemeSelector())

    // Close button
    const closeBtn = this.panel.querySelector('.theme-panel-close')
    DomEvent.on(closeBtn, 'click', () => this.close())

    // Control style buttons
    let currentControlStyle = initialControlStyle
    const controlStyleBtns = this.panel.querySelectorAll('.control-style-btn')
    controlStyleBtns.forEach((btn) => {
      DomEvent.on(btn, 'click', (e) => {
        const style = e.currentTarget.dataset.style
        currentControlStyle = style

        // Update active state
        controlStyleBtns.forEach(b => b.classList.remove('active'))
        e.currentTarget.classList.add('active')

        // Live preview and save
        this.themeControl.root.setAttribute('data-control-style', style)
        this._saveTheme(themeKey, currentValues, currentControlStyle)
      })
    })

    // Sliders
    const sliders = this.panel.querySelectorAll('input[type="range"]')
    const currentValues = { ...initialValues }

    sliders.forEach((slider) => {
      const key = slider.dataset.key
      const valueDisplay = this.panel.querySelector(`.slider-value[data-key="${key}"]`)

      DomEvent.on(slider, 'input', (e) => {
        const value = parseFloat(e.target.value)
        currentValues[key] = value

        // Update display value
        const unit = key === 'hueRotate' ? '°' : ''
        valueDisplay.textContent = value + unit

        // Update aria-valuenow and aria-label
        e.target.setAttribute('aria-valuenow', value)
        e.target.setAttribute('aria-label', `${this._getLabel(key)}: ${value}${unit}`)

        // Keep the preview responsive without persisting every input step
        this._previewFilter(themeKey, currentValues)
      })

      DomEvent.on(slider, 'change', () => {
        this._saveTheme(themeKey, currentValues, currentControlStyle)
      })
    })

    // Reset button
    const resetBtn = this.panel.querySelector('.theme-editor-reset')
    DomEvent.on(resetBtn, 'click', () => {
      this._resetTheme(themeKey)
    })
  }

  _previewFilter(themeKey, values) {
    const filterString = this._buildFilterString(values)

    // Temporarily update the filter
    const elements = document.querySelectorAll(this.themeControl.options.cssSelector)
    elements.forEach((el) => {
      el.style.filter = filterString
    })
  }

  _saveTheme(themeKey, values, controlStyle) {
    this.customFilters[themeKey] = {
      ...values,
      controlStyle: controlStyle,
    }
    this._saveCustomFilters()

    // Update theme
    const filterString = this._buildFilterString(values)
    this.themeControl.options.themes[themeKey].filter = filterString
    this.themeControl.options.themes[themeKey].controlStyle = controlStyle

    // Reapply current theme if it's the one being edited
    if (this.themeControl.getCurrentTheme() === themeKey) {
      this.themeControl.setTheme(themeKey)
    }
    else if (this.themeControl.options.onChange) {
      this.themeControl.options.onChange(themeKey, this.themeControl.options.themes[themeKey])
    }
  }

  _resetTheme(themeKey) {
    // Remove custom filter and controlStyle
    delete this.customFilters[themeKey]
    this._saveCustomFilters()

    // Restore original filter and controlStyle from user-provided themes
    // but KEEP user-defined properties like applyToSelectors
    const originalTheme = this.themeControl.originalThemes[themeKey]
    const currentTheme = this.themeControl.options.themes[themeKey]

    if (originalTheme && currentTheme) {
      // Only reset the editable properties (filter, controlStyle)
      // Keep other properties like applyToSelectors, icon, label, className
      currentTheme.filter = originalTheme.filter
      currentTheme.controlStyle = originalTheme.controlStyle
    }
    else if (!currentTheme) {
      // Theme doesn't exist - this shouldn't happen
      console.warn(`Theme "${themeKey}" not found`)
      return
    }
    else {
      // For themes not in originalThemes, we can't reset
      console.warn(`Theme "${themeKey}" has no original values, cannot reset filter values`)
    }

    // Reapply theme if it's currently active
    // Use setTheme to ensure proper application
    if (this.themeControl.getCurrentTheme() === themeKey) {
      this.themeControl.setTheme(themeKey)
    }
    else {
      // Fire onChange callback even if theme is not currently active
      if (this.themeControl.options.onChange) {
        this.themeControl.options.onChange(themeKey, this.themeControl.options.themes[themeKey])
      }
    }

    // Re-render editor panel with default values
    this._renderThemeEditor(themeKey)
  }

  _buildFilterString(values) {
    const EPS = 0.01
    const parts = []

    if (values.invert > EPS) parts.push(`invert(${values.invert})`)
    if (Math.abs(values.hueRotate) > EPS) parts.push(`hue-rotate(${values.hueRotate}deg)`)
    if (Math.abs(values.saturate - 1) > EPS) parts.push(`saturate(${values.saturate})`)
    if (Math.abs(values.brightness - 1) > EPS) parts.push(`brightness(${values.brightness})`)
    if (Math.abs(values.contrast - 1) > EPS) parts.push(`contrast(${values.contrast})`)
    if (values.sepia > EPS) parts.push(`sepia(${values.sepia})`)
    if (values.grayscale > EPS) parts.push(`grayscale(${values.grayscale})`)

    return parts.join(' ')
  }

  _parseFilterString(filterString) {
    const values = {}
    for (let i = 0; i < FILTER_DEFS.length; i++) {
      const { key, default: def } = FILTER_DEFS[i]
      if (filterString) {
        const match = filterString.match(FILTER_REGEXES[i])
        values[key] = match ? parseFloat(match[1]) : def
      }
      else {
        values[key] = def
      }
    }
    return values
  }
}
