// src/pages/CareTips/CareTips.jsx
const tips = [
  {
    title: 'Porcelain and ceramic',
    items: [
      'Wash by hand with warm water and a soft sponge, especially pieces with gold or silver trim.',
      'Keep metallic trim out of the microwave.',
      'Avoid sudden hot to cold changes. Do not pour boiling water into a cold cup.',
      'Stack plates with a soft cloth or paper between them to prevent scratches.',
    ],
  },
  {
    title: 'Stainless steel cutlery',
    items: [
      'Dry right after washing to avoid water spots.',
      'Do not soak for long or use bleach.',
      'Decorative or designer sets last longer when washed by hand.',
      'Store in the stand or tray so pieces do not scratch each other.',
    ],
  },
  {
    title: 'Plastic dispensers and containers',
    items: [
      'Wash with mild soap, and rinse the tap and seal well.',
      'Do not fill with boiling liquids unless the label says it is safe.',
      'Let it dry fully with the lid off before storing.',
      'Keep away from direct heat such as a hot stove top.',
    ],
  },
  {
    title: 'Hooks and racks',
    items: [
      'Hang only light kitchen items and spread the weight across the hooks.',
      'Check the fixing is still firm every few months.',
      'Wipe clean with a damp cloth.',
    ],
  },
];

export function CareTips() {
  return (
    <div className="page">
      <header className="page-head">
        <h1>Care tips</h1>
        <p>Simple habits that keep your kitchenware looking new for years.</p>
      </header>
      <div className="info-grid">
        {tips.map(t => (
          <section key={t.title} className="info-card">
            <h2>{t.title}</h2>
            <ul>{t.items.map(i => <li key={i}>{i}</li>)}</ul>
          </section>
        ))}
      </div>
    </div>
  );
}
