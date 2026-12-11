import React from 'react';

export const categoryNames = {
  trip: 'Trip',
  event_expense: 'Event / expense',
  reminder: 'Reminder',
  note: 'Note',
};

// Spans only, so the same card is valid inside a button, an article or a dialog.
export default function MemoryCard({ card, big = false, limit, titleAs: Title = 'span', showSummary = true }) {
  const rows = (card.details || []).filter(d => d.value).slice(0, limit);
  return <span className={'mcard' + (big ? ' mcard--big' : '')} data-category={card.category}>
    <span className="mcard__cat">{categoryNames[card.category] || 'Note'}</span>
    <Title className="mcard__title">{card.title}</Title>
    {showSummary && card.summary && <span className="mcard__summary">{card.summary}</span>}
    {rows.length > 0 && <span className="mcard__rows">{rows.map((d, i) =>
      <span key={i}><span className="mcard__k">{d.label}</span><span className="mcard__v">{d.value}</span></span>)}</span>}
  </span>;
}
