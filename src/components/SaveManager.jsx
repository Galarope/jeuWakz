import { useState } from 'react';
import { exportSave, parseSave } from '../game/logic.js';
import Modal from './Modal.jsx';

export default function SaveManager({ state, onImport, onClose }) {
  // Figé à l'ouverture : le code ne change pas pendant qu'on le copie.
  const [code] = useState(() => exportSave(state));
  const [input, setInput] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(null); // partie lue, en attente de confirmation

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('Code copié.');
    } catch {
      setMessage('Copie impossible : sélectionnez le code et copiez-le à la main.');
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `donjon-clicker-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function changeInput(value) {
    setInput(value);
    setPending(null);
    setMessage('');
  }

  async function readFile(event) {
    const file = event.target.files[0];
    // Permet de rechoisir le même fichier.
    event.target.value = '';
    if (file) changeInput((await file.text()).trim());
  }

  function submit() {
    if (pending) {
      onImport(pending);
      return;
    }
    const saved = parseSave(input);
    if (saved) {
      setPending(saved);
      setMessage('Sauvegarde valide. Elle remplacera votre partie actuelle.');
    } else {
      setMessage("Ce code n'est pas une sauvegarde de Donjon Clicker.");
    }
  }

  return (
    <Modal
      title="Sauvegarde"
      onClose={onClose}
      actions={
        <button type="button" className="btn" onClick={onClose}>
          Fermer
        </button>
      }
    >
      <div className="save">
        <label htmlFor="save-export">Votre partie actuelle</label>
        <textarea id="save-export" readOnly rows="3" value={code} onFocus={(e) => e.target.select()} />
        <div className="save__actions">
          <button type="button" className="btn" onClick={copy}>
            Copier
          </button>
          <button type="button" className="btn" onClick={download}>
            Télécharger
          </button>
        </div>

        <label htmlFor="save-import">Importer une partie</label>
        <textarea
          id="save-import"
          rows="3"
          placeholder="Collez un code ici"
          value={input}
          onChange={(event) => changeInput(event.target.value)}
        />
        <div className="save__actions">
          <label className="btn">
            Choisir un fichier
            <input type="file" accept=".txt,text/plain" onChange={readFile} className="sr-only" />
          </label>
          <button
            type="button"
            className={pending ? 'btn btn--danger' : 'btn'}
            disabled={!input.trim()}
            onClick={submit}
          >
            {pending ? 'Remplacer ma partie' : 'Importer'}
          </button>
        </div>

        <p role="status" className="save__message">
          {message}
        </p>
      </div>
    </Modal>
  );
}
