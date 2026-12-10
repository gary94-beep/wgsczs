// Fit a single line using its measured contents, including all digits and units.
// Width changes, new data, and font loading all trigger a fresh measurement.
const states = new WeakMap()
export const fitInline = {
  mounted(el, binding) {
    const state = { enabled: binding.value !== false, frame: 0, disposed: false, width: -1 }
    function measure() {
      state.frame = 0
      el.style.removeProperty('--inline-fit-size')
      if (!state.enabled || !el.clientWidth) return
      const available = el.getBoundingClientRect().width
      let font = parseFloat(getComputedStyle(el).fontSize)
      // Flex items cannot shrink or wrap: their overflow is the natural text width.
      for (let i = 0; i < 5; i++) {
        const first = el.firstElementChild?.getBoundingClientRect()
        const last = el.lastElementChild?.getBoundingClientRect()
        const used = first && last ? last.right - first.left : 0
        if (used <= available - 1) break
        font *= (available - 2) / used
        el.style.setProperty('--inline-fit-size', `${font.toFixed(3)}px`)
      }
    }
    state.schedule = () => {
      if (!state.disposed && !state.frame) state.frame = requestAnimationFrame(measure)
    }
    state.observer = new ResizeObserver(entries => {
      const width = entries[0].contentRect.width
      if (Math.abs(width - state.width) > .1) {
        state.width = width
        state.schedule()
      }
    })
    states.set(el, state)
    state.observer.observe(el)
    window.addEventListener('resize', state.schedule, { passive: true })
    document.fonts?.ready.then(state.schedule)
    state.schedule()
  },
  updated(el, binding) {
    const state = states.get(el)
    if (state) { state.enabled = binding.value !== false; state.schedule() }
  },
  beforeUnmount(el) {
    const state = states.get(el)
    if (!state) return
    state.disposed = true
    state.observer.disconnect()
    cancelAnimationFrame(state.frame)
    window.removeEventListener('resize', state.schedule)
    states.delete(el)
  }
}
