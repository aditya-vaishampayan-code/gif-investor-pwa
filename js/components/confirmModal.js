export function openConfirmModal(overlayRoot, { name, score, amountLabel, onConfirm, onCancel }) {
  overlayRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-label="Confirm rating">
        <p class="name">${name}</p>
        <p class="h2">Lock in ${score}/10?</p>
        <p class="warn">This is final. Ratings cannot be changed.</p>
        <div class="modal-actions">
          <button class="btn btn-primary" id="confirm-btn" type="button">Confirm — ${amountLabel}</button>
          <button class="btn btn-ghost" id="cancel-btn" type="button">Keep adjusting</button>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    overlayRoot.innerHTML = '';
  };

  overlayRoot.querySelector('#confirm-btn').addEventListener('click', () => {
    close();
    onConfirm();
  });
  overlayRoot.querySelector('#cancel-btn').addEventListener('click', () => {
    close();
    onCancel?.();
  });
}
