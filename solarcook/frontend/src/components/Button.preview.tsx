import React from 'react';
import { Button } from './Button';

const STATES = [
  { key: 'default', label: 'Default', className: '', props: {} },
  { key: 'hover', label: 'Hover', className: 'is-hover', props: {} },
  { key: 'focus', label: 'Focus', className: 'is-focus', props: {} },
  { key: 'active', label: 'Active', className: 'is-active', props: {} },
  { key: 'disabled', label: 'Disabled', className: 'is-disabled', props: { disabled: true } },
  { key: 'loading', label: 'Loading', className: 'is-loading', props: { loading: true } },
  { key: 'error', label: 'Error', className: 'is-error', props: { feedbackState: 'error' as const } },
  { key: 'success', label: 'Success', className: 'is-success', props: { feedbackState: 'success' as const } },
];

export function ButtonPreview() {
  return (
    <div className="min-h-screen font-sans">
      {/* Light Surface (Limestone) */}
      <section className="p-8 bg-limestone text-obsidian space-y-6">
        <header className="space-y-1 border-b border-mineral pb-4">
          <h1 className="font-serif text-3xl text-obsidian">SolarCook button system</h1>
          <p className="text-sm text-graphite">All eight states on Limestone (light) surface.</p>
        </header>

        <div className="space-y-3">
          {STATES.map((st) => (
            <div key={st.key} className="grid grid-cols-1 sm:grid-cols-5 items-center gap-4 py-2 border-b border-mineral">
              <span className="text-sm text-graphite">{st.label}</span>
              <Button variant="primary" className={st.className} {...st.props}>
                {st.key === 'loading' ? 'Logging meal…' : st.key === 'error' ? 'Retry log' : st.key === 'success' ? 'Meal logged' : 'Log solar meal'}
              </Button>
              <Button variant="ink" className={st.className} {...st.props}>
                Open observatory
              </Button>
              <Button variant="secondary" className={st.className} {...st.props}>
                Export CSV
              </Button>
              <Button variant="quiet" className={st.className} {...st.props}>
                Explore lab
              </Button>
            </div>
          ))}
        </div>
      </section>

      {/* Dark Surface (Kiln Charcoal) */}
      <section data-surface="dark" className="p-8 bg-charcoal text-linen space-y-6">
        <header className="space-y-1 border-b border-mineralDark pb-4">
          <h2 className="font-serif text-3xl text-linen">Dark surface controls</h2>
          <p className="text-sm text-ash">All eight states on Kiln Charcoal surface.</p>
        </header>

        <div className="space-y-3">
          {STATES.map((st) => (
            <div key={st.key} className="grid grid-cols-1 sm:grid-cols-5 items-center gap-4 py-2 border-b border-mineralDark">
              <span className="text-sm text-ash">{st.label}</span>
              <Button variant="primary" surface="dark" className={st.className} {...st.props}>
                Apply parameters
              </Button>
              <Button variant="ink" surface="dark" className={st.className} {...st.props}>
                Launch lab
              </Button>
              <Button variant="secondary" surface="dark" className={st.className} {...st.props}>
                Silva benchmark
              </Button>
              <Button variant="quiet" surface="dark" className={st.className} {...st.props}>
                Cancel
              </Button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
