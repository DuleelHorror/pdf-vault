import { useState } from 'react';

interface Props {
  existingTags: string[];
  onAdd: (tag: string) => void;
  onClose: () => void;
}

export function TagModal({ existingTags, onAdd, onClose }: Props) {
  const [value, setValue] = useState('');

  const handleSubmit = () => {
    const tag = value.trim().toLowerCase();
    if (tag) {
      onAdd(tag);
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>Agregar etiqueta</h3>
        <input
          type="text"
          placeholder="Nombre de la etiqueta..."
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          autoFocus
        />
        {existingTags.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
              Etiquetas existentes:
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {existingTags.map(tag => (
                <span
                  key={tag}
                  className="tag-chip"
                  onClick={() => { onAdd(tag); onClose(); }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSubmit}>Agregar</button>
        </div>
      </div>
    </div>
  );
}
