import { Component } from 'react'

/** Shows `fallback` (default: nothing) instead of crashing the page when something inside fails to render. */
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(`${this.props.label || 'Component'} failed to render`, error)
  }

  render() {
    return this.state.failed ? this.props.fallback ?? null : this.props.children
  }
}
