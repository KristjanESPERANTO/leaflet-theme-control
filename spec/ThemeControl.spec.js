import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { DEFAULT_THEMES, ThemeControl } from '../src/leaflet-theme-control.js'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('DEFAULT_THEMES', () => {
  it('should export default themes', () => {
    expect(DEFAULT_THEMES).toBeDefined()
    expect(Object.keys(DEFAULT_THEMES)).toContain('light')
    expect(Object.keys(DEFAULT_THEMES)).toContain('dark')
    expect(Object.keys(DEFAULT_THEMES)).toContain('grayscale')
    expect(Object.keys(DEFAULT_THEMES)).toContain('custom')
  })

  it('should have valid theme structure', () => {
    Object.values(DEFAULT_THEMES).forEach((theme) => {
      expect(theme).toHaveProperty('label')
      expect(theme).toHaveProperty('filter')
      expect(theme).toHaveProperty('icon')
      expect(theme).toHaveProperty('controlStyle')
    })
  })

  it('should have correct control styles', () => {
    expect(DEFAULT_THEMES.light.controlStyle).toBe('light')
    expect(DEFAULT_THEMES.dark.controlStyle).toBe('dark')
    expect(DEFAULT_THEMES.grayscale.controlStyle).toBe('light')
  })
})

describe('localStorage Integration', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should allow storing and retrieving theme keys', () => {
    const key = 'test-theme'
    const value = 'dark'

    localStorage.setItem(key, value)
    expect(localStorage.getItem(key)).toBe(value)
  })

  it('should handle missing keys gracefully', () => {
    expect(localStorage.getItem('nonexistent')).toBeNull()
  })

  it('should allow removing items', () => {
    localStorage.setItem('temp', 'value')
    localStorage.removeItem('temp')
    expect(localStorage.getItem('temp')).toBeNull()
  })

  it('should clear all items', () => {
    localStorage.setItem('key1', 'value1')
    localStorage.setItem('key2', 'value2')
    localStorage.clear()
    expect(localStorage.getItem('key1')).toBeNull()
    expect(localStorage.getItem('key2')).toBeNull()
  })
})

describe('Theme Filter Strings', () => {
  it('should have valid CSS filter syntax for dark theme', () => {
    const darkFilter = DEFAULT_THEMES.dark.filter
    expect(darkFilter).toMatch(/invert\(/)
    expect(darkFilter).toMatch(/hue-rotate\(/)
  })

  it('should have no filter for light theme', () => {
    expect(DEFAULT_THEMES.light.filter).toBe('')
  })

  it('should have grayscale filter for grayscale theme', () => {
    const grayscaleFilter = DEFAULT_THEMES.grayscale.filter
    expect(grayscaleFilter).toMatch(/grayscale\(/)
  })
})

describe('ThemeControl lifecycle', () => {
  it('should restore resources after removing and re-adding', () => {
    const mapContainer = document.createElement('div')
    const map = { getContainer: () => mapContainer }
    const control = new ThemeControl({ enableEditor: true })
    const firstEditor = control.editor

    control.onAdd(map)
    control.onRemove()
    control.onAdd(map)

    expect(control._abortController.signal.aborted).toBe(false)
    expect(control._langObserver).not.toBeNull()
    expect(control.editor).not.toBe(firstEditor)
    expect(control.editor.panel.parentNode).toBe(mapContainer)
    expect(control.button).toBeInstanceOf(HTMLButtonElement)
  })
})

describe('ThemeControl system theme detection', () => {
  it('should keep automatic theme changes unsaved', () => {
    let onChange
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: '(prefers-color-scheme: dark)',
      addEventListener: vi.fn((event, listener) => {
        onChange = listener
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })

    const control = new ThemeControl({ addButton: false })
    onChange({ matches: true })

    expect(control.getCurrentTheme()).toBe('dark')
    expect(localStorage.getItem('leaflet-theme')).toBeNull()
    expect(control.savedTheme).toBeNull()
  })

  it('should stop automatic changes after a manual selection', () => {
    let onChange
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: '(prefers-color-scheme: dark)',
      addEventListener: vi.fn((event, listener) => {
        onChange = listener
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })

    const control = new ThemeControl({ addButton: false })
    control.setTheme('light')
    onChange({ matches: true })

    expect(control.getCurrentTheme()).toBe('light')
    expect(localStorage.getItem('leaflet-theme')).toBe('light')
  })

  it('should ignore an unknown saved theme', () => {
    let onChange
    localStorage.setItem('leaflet-theme', 'unknown')
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: '(prefers-color-scheme: dark)',
      addEventListener: vi.fn((event, listener) => {
        onChange = listener
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })

    const control = new ThemeControl({ addButton: false })
    onChange({ matches: true })

    expect(control.savedTheme).toBeNull()
    expect(control.getCurrentTheme()).toBe('dark')
  })
})

describe('Theme persistence failures', () => {
  it('should apply a theme when reading storage fails', () => {
    const getItem = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable')
    })
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})

    const control = new ThemeControl({ addButton: false })

    expect(control.getCurrentTheme()).toBe('light')
    expect(control.savedTheme).toBeNull()
    getItem.mockRestore()
    consoleError.mockRestore()
  })

  it('should apply a theme when writing storage fails', () => {
    const onChange = vi.fn()
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('Storage quota exceeded')
    })
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const control = new ThemeControl({ addButton: false, onChange })

    control.setTheme('dark')

    expect(control.getCurrentTheme()).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(onChange).toHaveBeenLastCalledWith('dark', control.options.themes.dark)
    setItem.mockRestore()
    consoleError.mockRestore()
  })

  it('should ignore malformed custom filter storage', () => {
    localStorage.setItem('leaflet-theme-custom-filters', 'null')

    const control = new ThemeControl({ addButton: false, enableEditor: true })

    expect(control.options.themes.dark.filter).toBe(DEFAULT_THEMES.dark.filter)
  })

  it('should update custom filters when saving storage fails', () => {
    const control = new ThemeControl({ addButton: false, enableEditor: true })
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('Storage quota exceeded')
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})

    control.editor._saveTheme('dark', { invert: 0.5 }, 'dark')

    expect(control.options.themes.dark.filter).toBe('invert(0.5)')
  })
})

describe('ThemeEditor changes', () => {
  it('should return focus to the trigger after selecting a theme', () => {
    const mapContainer = document.createElement('div')
    document.body.appendChild(mapContainer)
    const control = new ThemeControl({ enableEditor: true })
    mapContainer.appendChild(control.onAdd({ getContainer: () => mapContainer }))
    control.button.focus()

    control.editor.openThemeSelector()
    control.editor.panel.querySelector('.theme-select-btn[data-theme="dark"]').click()

    expect(document.activeElement).toBe(control.button)
  })

  it('should return focus to the trigger after closing with Escape', () => {
    const mapContainer = document.createElement('div')
    document.body.appendChild(mapContainer)
    const control = new ThemeControl({ enableEditor: true })
    mapContainer.appendChild(control.onAdd({ getContainer: () => mapContainer }))
    control.button.focus()

    control.editor.openThemeSelector()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    expect(document.activeElement).toBe(control.button)
  })

  it('should open the editor directly through the public API', () => {
    const mapContainer = document.createElement('div')
    document.body.appendChild(mapContainer)
    const control = new ThemeControl({ enableEditor: true })
    mapContainer.appendChild(control.onAdd({ getContainer: () => mapContainer }))
    control.button.focus()

    control.editor.openThemeEditor('dark')

    expect(control.editor.isOpen).toBe(true)
    expect(control.editor.panel.style.display).toBe('block')
    expect(control.editor.currentView).toBe('editor')
    control.onRemove()
  })

  it('should trap focus inside the open editor', () => {
    const mapContainer = document.createElement('div')
    document.body.appendChild(mapContainer)
    const control = new ThemeControl({ enableEditor: true })
    mapContainer.appendChild(control.onAdd({ getContainer: () => mapContainer }))
    control.editor.openThemeSelector()
    const focusable = control.editor.panel.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), input:not([disabled])')
    const first = focusable[0]
    const last = focusable[focusable.length - 1]

    last.focus()
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(first)

    first.focus()
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true, shiftKey: true }))
    expect(document.activeElement).toBe(last)
    control.onRemove()
  })

  it('should use roving tab focus for the theme radio group', () => {
    const mapContainer = document.createElement('div')
    document.body.appendChild(mapContainer)
    const control = new ThemeControl({ enableEditor: true })
    mapContainer.appendChild(control.onAdd({ getContainer: () => mapContainer }))
    control.editor.openThemeSelector()
    const buttons = control.editor.panel.querySelectorAll('.theme-select-btn')

    expect(Array.from(buttons, button => button.tabIndex)).toEqual([0, -1, -1, -1])

    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))

    expect(document.activeElement).toBe(buttons[1])
    expect(Array.from(buttons, button => button.tabIndex)).toEqual([-1, 0, -1, -1])
    control.onRemove()
  })

  it('should preview slider input and save only on change', () => {
    const mapContainer = document.createElement('div')
    document.body.appendChild(mapContainer)
    const control = new ThemeControl({ enableEditor: true })
    mapContainer.appendChild(control.onAdd({ getContainer: () => mapContainer }))
    control.editor.openThemeEditor('dark')
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {})
    const saveTheme = vi.spyOn(control.editor, '_saveTheme')
    const previewFilter = vi.spyOn(control.editor, '_previewFilter')
    const slider = control.editor.panel.querySelector('input[data-key="invert"]')

    slider.value = '0.4'
    slider.dispatchEvent(new Event('input', { bubbles: true }))
    slider.value = '0.7'
    slider.dispatchEvent(new Event('input', { bubbles: true }))

    expect(previewFilter).toHaveBeenCalledTimes(2)
    expect(saveTheme).not.toHaveBeenCalled()

    slider.dispatchEvent(new Event('change', { bubbles: true }))

    expect(saveTheme).toHaveBeenCalledTimes(1)
    expect(saveTheme).toHaveBeenCalledWith('dark', expect.objectContaining({ invert: 0.7 }), 'dark')
    control.onRemove()
  })

  it('should notify onChange once when editing the active theme', () => {
    const onChange = vi.fn()
    const control = new ThemeControl({
      addButton: false,
      enableEditor: true,
      defaultTheme: 'dark',
      onChange,
    })
    onChange.mockClear()

    control.editor._saveTheme('dark', { invert: 1 }, 'dark')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('dark', control.options.themes.dark)
  })

  it('should notify onChange when editing an inactive theme', () => {
    const onChange = vi.fn()
    const control = new ThemeControl({
      addButton: false,
      enableEditor: true,
      defaultTheme: 'light',
      onChange,
    })
    onChange.mockClear()

    control.editor._saveTheme('dark', { invert: 1 }, 'dark')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('dark', control.options.themes.dark)
  })
})

describe('ThemeControl with Custom Themes', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('should store original theme values on initialization', () => {
    const customThemes = {
      ...DEFAULT_THEMES,
      dark: {
        ...DEFAULT_THEMES.dark,
        filter: 'invert(1) hue-rotate(200deg) saturate(0.9) brightness(0.9)',
      },
    }

    const control = new ThemeControl({
      themes: customThemes,
      addButton: false,
    })

    expect(control.originalThemes).toBeDefined()
    expect(control.originalThemes.dark).toBeDefined()
    expect(control.originalThemes.dark.filter).toBe('invert(1) hue-rotate(200deg) saturate(0.9) brightness(0.9)')
  })

  it('should store original theme values for default themes when no custom themes provided', () => {
    const control = new ThemeControl({
      addButton: false,
    })

    expect(control.originalThemes).toBeDefined()
    expect(control.originalThemes.dark).toBeDefined()
    expect(control.originalThemes.dark.filter).toBe(DEFAULT_THEMES.dark.filter)
    expect(control.originalThemes.light.filter).toBe(DEFAULT_THEMES.light.filter)
  })

  it('should preserve all original theme properties', () => {
    const customThemes = {
      light: {
        ...DEFAULT_THEMES.light,
        filter: '',
      },
      dark: {
        ...DEFAULT_THEMES.dark,
        filter: 'invert(1) hue-rotate(200deg)',
        controlStyle: 'dark',
      },
      custom: {
        label: 'My Custom',
        filter: 'sepia(0.5)',
        controlStyle: 'light',
      },
    }

    const control = new ThemeControl({
      themes: customThemes,
      addButton: false,
    })

    expect(control.originalThemes.light.filter).toBe('')
    expect(control.originalThemes.dark.filter).toBe('invert(1) hue-rotate(200deg)')
    expect(control.originalThemes.dark.controlStyle).toBe('dark')
    expect(control.originalThemes.custom.filter).toBe('sepia(0.5)')
    expect(control.originalThemes.custom.controlStyle).toBe('light')
  })

  it('should not mutate DEFAULT_THEMES when using custom themes', () => {
    const originalDarkFilter = DEFAULT_THEMES.dark.filter

    const customThemes = {
      ...DEFAULT_THEMES,
      dark: {
        ...DEFAULT_THEMES.dark,
        filter: 'invert(1) hue-rotate(200deg)',
      },
    }

    const control = new ThemeControl({
      themes: customThemes,
      addButton: false,
    })

    // Control should use the custom filter
    expect(control.originalThemes.dark.filter).toBe('invert(1) hue-rotate(200deg)')

    // DEFAULT_THEMES should remain unchanged
    expect(DEFAULT_THEMES.dark.filter).toBe(originalDarkFilter)
  })
})
