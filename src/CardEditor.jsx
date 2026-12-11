import React, { useId } from 'react';
import './dashboard.css';

export const categoryNames = {
  trip: 'Trip',
  event_expense: 'Event / expense',
  reminder: 'Reminder',
  note: 'Note',
};

export function cleanCardFields({ category, title, summary, details }) {
  return {
    category,
    title: title.trim(),
    summary: summary.trim(),
    details: details
      .filter(({ label, value }) => label.trim() && value.trim())
      .map(({ key, label, value }) => ({ key, label: label.trim(), value: value.trim() })),
  };
}

export default function CardEditor({ draft, onChange }) {
  const group = useId();
  const change = (field, value) => onChange({ ...draft, [field]: value });
  const changeDetail = (index, field, value) => change('details', draft.details.map((detail, i) =>
    i === index ? { ...detail, [field]: value } : detail));

  return (
    <div className="fr-editor">
      <label>Title<input required maxLength={180} value={draft.title} onChange={e => change('title', e.target.value)} /></label>
      <label>Category<select value={draft.category} onChange={e => change('category', e.target.value)}>
        {Object.entries(categoryNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <label>Summary<textarea rows={3} maxLength={1200} value={draft.summary} onChange={e => change('summary', e.target.value)} /></label>
      <fieldset className="fr-detail-editor">
        <legend>Details</legend>
        {draft.details.map((detail, index) => (
          <div className="fr-detail-fields" key={`${group}-${index}`}>
            <label><span>Label</span><input aria-label={`Detail ${index + 1} label`} maxLength={64} value={detail.label} onChange={e => changeDetail(index, 'label', e.target.value)} /></label>
            <label><span>Value</span><input aria-label={`Detail ${index + 1} value`} maxLength={320} value={detail.value} onChange={e => changeDetail(index, 'value', e.target.value)} /></label>
            <button type="button" className="fr-remove-detail" aria-label={`Remove ${detail.label || 'detail'}`} onClick={() => change('details', draft.details.filter((_, i) => i !== index))}>×</button>
          </div>
        ))}
        {draft.details.length < 16 && <button className="fr-text-button" type="button" onClick={() => change('details', [...draft.details, { key: crypto.randomUUID(), label: '', value: '' }])}>+ Add detail</button>}
      </fieldset>
    </div>
  );
}
