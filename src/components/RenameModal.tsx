import { useState } from 'react';

interface Props {
  currentName: string;
  onRename: (name: string) => void;
  onClose: () => void;
}

export function RenameModal({ currentName, onRename, onClose }: Props) {
  const [value, setValue] = useState(currentName);

  const handleSubmit = () => {
    const name = value.trim();
    if (name) {
      onRename(name);
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>Renombrar documento</h3>
        <input
          type="text"
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          autoFocus
        />
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSubmit}>Guardar</button>
        </div>
      </div>
    </div>
  );
}
