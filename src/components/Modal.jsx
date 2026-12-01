import { useEffect, useRef } from 'react';

/** Fenêtre basée sur <dialog> : focus piégé et fermeture avec Échap. */
export default function Modal({ title, onClose, children, actions }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    // Le focus va au bouton du bas : on revient en haut pour lire depuis le début.
    dialog.scrollTop = 0;
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === ref.current && onClose()}
    >
      <div className="modal__box">
        <h2 id="modal-title">{title}</h2>
        <div className="modal__body">{children}</div>
        <div className="modal__actions">{actions}</div>
      </div>
    </dialog>
  );
}
